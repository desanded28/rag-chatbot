"""
Semantic search over indexed document chunks using numpy vector store + sentence-transformers.
"""

from sentence_transformers import SentenceTransformer
from vector_store import store

EMBED_MODEL = SentenceTransformer("all-MiniLM-L6-v2")


def query_documents(question: str, top_k: int = 5) -> list[dict]:
    """
    Retrieve the most relevant document chunks for a given question.
    Returns list of {text, metadata, score} sorted by relevance.
    """
    if store.count() == 0:
        return []

    # Embed the question
    query_embedding = EMBED_MODEL.encode([question])[0].tolist()

    # Search vector store
    results = store.query(query_embedding=query_embedding, top_k=top_k)

    chunks = []
    for r in results:
        chunks.append({
            "text": r["document"],
            "metadata": r["metadata"],
            "score": r["score"],
        })

    return chunks
