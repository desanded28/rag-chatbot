"""
RAG Chatbot — Retrieval-Augmented Generation over your PDF documents.
Uses local sentence-transformers for embeddings (free, no API key).
Supports Ollama (free local LLM) or any OpenAI-compatible API.
"""

import os
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from ingestion import ingest_pdf, get_collection_stats
from retrieval import query_documents
from generation import generate_answer
from vector_store import store

app = FastAPI(title="RAG Chatbot", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    question: str
    top_k: int = 5


class ChatResponse(BaseModel):
    answer: str
    sources: list[dict]
    model: str


@app.get("/")
async def root():
    return {"message": "RAG Chatbot API", "docs": "/docs"}


@app.post("/api/upload")
async def upload_pdf(file: UploadFile = File(...)):
    """Upload a PDF document for indexing."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are supported")

    content = await file.read()
    # read the whole thing into memory — not ideal but PDFs aren't usually huge
    if len(content) > 20 * 1024 * 1024:  # 20MB limit
        raise HTTPException(400, "File too large (max 20MB)")

    result = ingest_pdf(content, file.filename)
    return result


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """Ask a question — retrieves relevant chunks and generates an answer."""
    if not req.question.strip():
        raise HTTPException(400, "Question cannot be empty")

    # Retrieve relevant document chunks
    chunks = query_documents(req.question, top_k=req.top_k)

    # no chunks = nothing indexed yet, bail early instead of hitting the LLM
    if not chunks:
        return ChatResponse(
            answer="I don't have any documents to answer from. Please upload a PDF first.",
            sources=[],
            model="none",
        )

    # Generate answer using LLM
    answer, model = await generate_answer(req.question, chunks)

    # truncate source text for the response — full chunks can be pretty long
    sources = [
        {
            "text": c["text"][:200] + "..." if len(c["text"]) > 200 else c["text"],
            "source": c["metadata"].get("source", "unknown"),
            "page": c["metadata"].get("page", "?"),
            "score": round(c["score"], 3),
        }
        for c in chunks
    ]

    return ChatResponse(answer=answer, sources=sources, model=model)


@app.get("/api/stats")
async def stats():
    """Get document collection statistics."""
    return get_collection_stats()


@app.delete("/api/documents")
async def clear_documents():
    """Clear all indexed documents."""
    store.delete_all()
    return {"message": "All documents cleared"}
