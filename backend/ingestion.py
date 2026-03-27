"""
PDF ingestion pipeline: extract text -> chunk -> embed -> store in numpy vector store.
Uses sentence-transformers for embeddings (runs locally, no API key needed).
"""

import io
import hashlib
from PyPDF2 import PdfReader
from sentence_transformers import SentenceTransformer
from vector_store import store

# downloads on first run (~90MB), then cached — no API key needed
EMBED_MODEL = SentenceTransformer("all-MiniLM-L6-v2")

CHUNK_SIZE = 500       # characters per chunk — sweet spot between context and granularity
CHUNK_OVERLAP = 100    # overlap so we don't split a sentence right in the middle


def extract_text_from_pdf(pdf_bytes: bytes) -> list[dict]:
    """Extract text page by page from a PDF."""
    reader = PdfReader(io.BytesIO(pdf_bytes))
    pages = []
    for i, page in enumerate(reader.pages):
        text = page.extract_text() or ""
        if text.strip():
            pages.append({"page": i + 1, "text": text.strip()})
    return pages


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """Split text into overlapping chunks."""
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        if chunk.strip():
            chunks.append(chunk.strip())
        start += chunk_size - overlap
    return chunks


def ingest_pdf(pdf_bytes: bytes, filename: str) -> dict:
    """Full pipeline: PDF -> pages -> chunks -> embeddings -> vector store."""
    # Extract text
    pages = extract_text_from_pdf(pdf_bytes)
    if not pages:
        return {"error": "No text could be extracted from the PDF"}

    # Chunk all pages
    all_chunks = []
    for page in pages:
        chunks = chunk_text(page["text"])
        for chunk in chunks:
            all_chunks.append({
                "text": chunk,
                "metadata": {"source": filename, "page": page["page"]},
            })

    if not all_chunks:
        return {"error": "No meaningful text chunks found"}

    # Generate embeddings
    texts = [c["text"] for c in all_chunks]
    # batch encode is way faster than one-by-one
    embeddings = EMBED_MODEL.encode(texts).tolist()

    # Store in vector store
    # deterministic IDs so re-uploading the same PDF upserts instead of duplicating
    ids = [
        hashlib.md5(f"{filename}:{i}:{c['text'][:50]}".encode()).hexdigest()
        for i, c in enumerate(all_chunks)
    ]

    store.add(
        ids=ids,
        documents=texts,
        embeddings=embeddings,
        metadatas=[c["metadata"] for c in all_chunks],
    )

    return {
        "filename": filename,
        "pages": len(pages),
        "chunks": len(all_chunks),
        "message": f"Indexed {len(all_chunks)} chunks from {len(pages)} pages",
    }


def get_collection_stats() -> dict:
    """Return stats about the document collection."""
    try:
        count = store.count()
        if count > 0:
            metadatas = store.get_all_metadatas()
            # dedupe by filename to get unique document count
            sources = set()
            for m in metadatas:
                sources.add(m.get("source", "unknown"))
            return {
                "total_chunks": count,
                "documents": list(sources),
                "document_count": len(sources),
            }
        return {"total_chunks": 0, "documents": [], "document_count": 0}
    except Exception:
        return {"total_chunks": 0, "documents": [], "document_count": 0}
