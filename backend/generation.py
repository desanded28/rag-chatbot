"""
Answer generation using LLM.
Supports:
  1. Ollama (free, local) — default
  2. Any OpenAI-compatible API (set OPENAI_API_KEY + OPENAI_BASE_URL)
  3. Fallback: returns retrieved context without LLM generation
"""

import os
import httpx

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2")

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-3.5-turbo")


def build_prompt(question: str, chunks: list[dict]) -> str:
    """Build the RAG prompt with retrieved context."""
    # join chunks with separators so the LLM can tell them apart
    context = "\n\n---\n\n".join(
        f"[Source: {c['metadata'].get('source', '?')}, Page {c['metadata'].get('page', '?')}]\n{c['text']}"
        for c in chunks
    )

    return f"""You are a helpful assistant that answers questions based on the provided document context.
Use ONLY the information from the context below to answer. If the context doesn't contain enough information, say so.
Be concise and cite which document/page your answer comes from.

CONTEXT:
{context}

QUESTION: {question}

ANSWER:"""


async def generate_with_ollama(prompt: str) -> tuple[str, str]:
    """Generate answer using local Ollama."""
    # 60s timeout because local models can be slow on first load
    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(
            f"{OLLAMA_URL}/api/generate",
            json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False},
        )
        resp.raise_for_status()
        data = resp.json()
        return data.get("response", ""), f"ollama/{OLLAMA_MODEL}"


async def generate_with_openai(prompt: str) -> tuple[str, str]:
    """Generate answer using OpenAI-compatible API."""
    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(
            f"{OPENAI_BASE_URL}/chat/completions",
            headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
            json={
                "model": OPENAI_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.3,  # keep it factual, less creative
                "max_tokens": 1000,
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"], f"openai/{OPENAI_MODEL}"


def fallback_answer(chunks: list[dict]) -> tuple[str, str]:
    """When no LLM is available, return the most relevant chunks directly."""
    parts = []
    for i, c in enumerate(chunks[:3], 1):
        source = c["metadata"].get("source", "unknown")
        page = c["metadata"].get("page", "?")
        parts.append(f"**Source {i}** ({source}, page {page}):\n{c['text']}")

    answer = (
        "No LLM is configured, so here are the most relevant passages from your documents:\n\n"
        + "\n\n---\n\n".join(parts)
        + "\n\nTo get AI-generated answers, install Ollama (free) — see SETUP.md."
    )
    return answer, "fallback/none"


async def generate_answer(question: str, chunks: list[dict]) -> tuple[str, str]:
    """Try Ollama first, then OpenAI, then fallback."""
    prompt = build_prompt(question, chunks)

    # try ollama first since it's free and local
    try:
        return await generate_with_ollama(prompt)
    except Exception:
        pass  # ollama probably not running, try the next option

    # fall back to openai-compatible API if a key is set
    if OPENAI_API_KEY:
        try:
            return await generate_with_openai(prompt)
        except Exception:
            pass

    # Fallback — just show retrieved context
    return fallback_answer(chunks)
