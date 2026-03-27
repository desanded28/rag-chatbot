# RAG Document Chatbot

Upload PDFs and ask questions about them. Uses retrieval-augmented generation to find relevant chunks and generate answers with source citations.

## How it works

1. Upload a PDF → it gets split into chunks and embedded with sentence-transformers
2. Embeddings are stored in ChromaDB (local vector database)
3. Ask a question → semantic search finds the most relevant chunks
4. Relevant chunks + your question get sent to a local LLM via Ollama
5. You get an answer with page numbers pointing back to the source

Everything runs locally. No API keys, no external calls, no data leaving your machine.

## Stack

- **Backend:** Python, FastAPI
- **Embeddings:** sentence-transformers (all-MiniLM-L6-v2)
- **Vector DB:** ChromaDB
- **LLM:** Ollama (runs locally, tested with Mistral and Llama 3)
- **Frontend:** React, TypeScript

## Project structure

```
backend/
  main.py          - FastAPI app, routes
  ingestion.py     - PDF parsing, chunking, embedding
  retrieval.py     - semantic search against ChromaDB
  generation.py    - LLM prompt construction, streaming responses
  vector_store.py  - ChromaDB wrapper
frontend/          - React app with chat interface
```

## Running it

You'll need Ollama installed with a model pulled (`ollama pull mistral`).

```bash
# backend
cd backend && pip install -r requirements.txt && python main.py

# frontend
cd frontend && npm install && npm run dev
```

## What I learned

The biggest challenge was chunking strategy. Splitting by fixed character count broke sentences mid-word and lost context. I ended up using overlapping chunks with sentence boundary detection, which made retrieval accuracy noticeably better. Also learned that embedding model choice matters more than LLM choice for answer quality — garbage retrieval means garbage generation regardless of how good the LLM is.
