# RAG Chatbot — PDF Q&A with Retrieval-Augmented Generation

**Target companies:** SAP (RAG, Document AI, Analytics roles), any AI/ML role
**Stack:** Python FastAPI, ChromaDB (vector store), sentence-transformers (embeddings), Ollama (free local LLM)

## What It Does
Upload PDFs → automatically chunks and indexes them with semantic embeddings → ask questions in natural language → retrieves relevant passages and generates answers using a local LLM.

**Key features:**
- PDF ingestion with automatic text extraction and chunking
- Semantic search using sentence-transformers (all-MiniLM-L6-v2)
- ChromaDB vector store with cosine similarity
- LLM answer generation via Ollama (free, local, no API key)
- Fallback mode: works without LLM by showing relevant passages
- Source citations with page numbers

## YOUR SETUP (one-time)

### 1. Python virtual environment
```bash
cd rag-chatbot/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 2. Install Ollama (free local LLM) — OPTIONAL but recommended
```bash
brew install ollama
ollama pull llama3.2
```
This downloads a ~2GB model. Runs on CPU, no GPU needed.
If you skip this, the chatbot still works — it just shows relevant passages without generating answers.

### 3. Run it
```bash
# Terminal 1: Start Ollama (if installed)
ollama serve

# Terminal 2: Start the API
cd rag-chatbot/backend
source venv/bin/activate
uvicorn main:app --reload --port 8001
```

API at http://localhost:8001 | Docs at http://localhost:8001/docs

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/upload | Upload a PDF for indexing |
| POST | /api/chat | Ask a question |
| GET | /api/stats | Get collection stats |
| DELETE | /api/documents | Clear all documents |

## Quick Demo
```bash
# Upload a PDF
curl -X POST http://localhost:8001/api/upload \
  -F "file=@your-document.pdf"

# Ask a question
curl -X POST http://localhost:8001/api/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the main topic of this document?"}'

# Check stats
curl http://localhost:8001/api/stats
```

## Architecture
```
PDF Upload → PyPDF2 text extraction
           → Chunking (500 chars, 100 overlap)
           → sentence-transformers embedding
           → ChromaDB storage

Question  → Embed question
          → ChromaDB cosine similarity search
          → Top-K chunks retrieved
          → LLM prompt with context
          → Answer with source citations
```

## Cost: $0
- Embeddings: sentence-transformers runs locally (free)
- Vector store: ChromaDB runs locally (free)
- LLM: Ollama runs locally (free)
- No API keys required
