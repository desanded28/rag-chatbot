"""
Simple in-memory vector store using numpy cosine similarity.
Replaces ChromaDB to avoid Pydantic v1 incompatibility on Python 3.14.
Persists to disk via pickle.
"""

import os
import pickle
import numpy as np
from typing import Optional


class VectorStore:
    """Numpy-based vector store with cosine similarity search and pickle persistence."""

    def __init__(self, storage_path: str = "./vector_db"):
        self.storage_path = storage_path
        self.file_path = os.path.join(storage_path, "store.pkl")
        self._documents: list[str] = []
        self._embeddings: list[list[float]] = []
        self._metadatas: list[dict] = []
        self._ids: list[str] = []
        self._load()

    def _load(self):
        """Load persisted data from disk if available."""
        if os.path.exists(self.file_path):
            try:
                with open(self.file_path, "rb") as f:
                    data = pickle.load(f)
                self._documents = data.get("documents", [])
                self._embeddings = data.get("embeddings", [])
                self._metadatas = data.get("metadatas", [])
                self._ids = data.get("ids", [])
            except Exception:
                # pickle file is probably corrupted — just start over
                self._documents = []
                self._embeddings = []
                self._metadatas = []
                self._ids = []

    def _save(self):
        """Persist current state to disk."""
        os.makedirs(self.storage_path, exist_ok=True)
        data = {
            "documents": self._documents,
            "embeddings": self._embeddings,
            "metadatas": self._metadatas,
            "ids": self._ids,
        }
        with open(self.file_path, "wb") as f:
            pickle.dump(data, f)

    def add(
        self,
        ids: list[str],
        documents: list[str],
        embeddings: list[list[float]],
        metadatas: Optional[list[dict]] = None,
    ):
        """Add or upsert documents with their embeddings and metadata."""
        if metadatas is None:
            metadatas = [{}] * len(documents)

        for i, doc_id in enumerate(ids):
            if doc_id in self._ids:
                # same ID means same chunk — overwrite instead of duplicating
                idx = self._ids.index(doc_id)
                self._documents[idx] = documents[i]
                self._embeddings[idx] = embeddings[i]
                self._metadatas[idx] = metadatas[i]
            else:
                self._ids.append(doc_id)
                self._documents.append(documents[i])
                self._embeddings.append(embeddings[i])
                self._metadatas.append(metadatas[i])

        self._save()

    def query(
        self, query_embedding: list[float], top_k: int = 5
    ) -> list[dict]:
        """
        Find the top_k most similar documents by cosine similarity.
        Returns list of {id, document, metadata, score} sorted by score descending.
        """
        if not self._embeddings:
            return []

        query_vec = np.array(query_embedding, dtype=np.float32)
        stored = np.array(self._embeddings, dtype=np.float32)

        # Cosine similarity
        query_norm = np.linalg.norm(query_vec)
        stored_norms = np.linalg.norm(stored, axis=1)

        # zero-vector query is nonsense, bail
        if query_norm == 0:
            return []
        # replace zero norms with 1 to avoid div-by-zero — those docs just won't match
        safe_norms = np.where(stored_norms == 0, 1.0, stored_norms)

        similarities = stored @ query_vec / (safe_norms * query_norm)

        # argsort gives ascending, so reverse to get highest similarity first
        k = min(top_k, len(similarities))
        top_indices = np.argsort(similarities)[::-1][:k]

        results = []
        for idx in top_indices:
            results.append({
                "id": self._ids[idx],
                "document": self._documents[idx],
                "metadata": self._metadatas[idx],
                "score": float(similarities[idx]),
            })

        return results

    def count(self) -> int:
        """Return the number of stored documents."""
        return len(self._ids)

    def get_all_metadatas(self) -> list[dict]:
        """Return all stored metadata entries."""
        return list(self._metadatas)

    def delete_all(self):
        """Remove all documents and delete persisted data."""
        self._documents = []
        self._embeddings = []
        self._metadatas = []
        self._ids = []
        if os.path.exists(self.file_path):
            os.remove(self.file_path)


# singleton so ingestion and retrieval use the same in-memory store
_default_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vector_db")
store = VectorStore(storage_path=_default_path)
