# DocMindAI

DocMindAI is an AI PDF assistant built with FastAPI, Qdrant, Valkey/Redis, RQ workers, and OpenRouter. Upload one or more PDFs, index them in the background, ask questions in a web chat UI, and inspect answer citations by source file and page.

## Architecture

- FastAPI serves the API and the static frontend from one backend.
- RQ workers process long-running PDF indexing and chat jobs.
- Valkey/Redis stores the queue state.
- Qdrant stores vector embeddings plus document, page, chunk, and text metadata.
- OpenRouter powers both embeddings and chat completions.
- A small JSON metadata store tracks local uploaded files and indexing status.

## File Tree

```text
.
+-- docmind/
|   +-- api/
|   |   +-- __init__.py
|   |   +-- routes.py
|   +-- core/
|   |   +-- __init__.py
|   |   +-- config.py
|   |   +-- logging.py
|   |   +-- rq.py
|   +-- services/
|   |   +-- __init__.py
|   |   +-- metadata_store.py
|   |   +-- openrouter.py
|   |   +-- pdf_processing.py
|   |   +-- rag.py
|   |   +-- vector_store.py
|   +-- workers/
|   |   +-- __init__.py
|   |   +-- tasks.py
|   +-- __init__.py
|   +-- main.py
|   +-- schemas.py
+-- frontend/
|   +-- index.html
|   +-- static/
|       +-- app.js
|       +-- styles.css
+-- rag/
|   +-- chat.py
|   +-- docker-compose.yml
|   +-- index.py
|   +-- nodejs.pdf
+-- rag_queue/
|   +-- client/rq_client.py
|   +-- queues/worker.py
|   +-- docker-compose.yml
|   +-- main.py
|   +-- server.py
+-- storage/
+-- .env.example
+-- Dockerfile
+-- docker-compose.yml
+-- requirements.txt
+-- README.md
```

## Setup

Create `.env` from the example:

```bash
cp .env.example .env
```

Required values:

```env
OPENROUTER_API_KEY=sk-or-v1-your-key
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_EMBEDDING_MODEL=nvidia/llama-nemotron-embed-vl-1b-v2:free
OPENROUTER_CHAT_MODEL=nvidia/nemotron-3-nano-30b-a3b:free
QDRANT_URL=http://localhost:6333
QDRANT_COLLECTION=docmind_chunks
REDIS_URL=redis://localhost:6379/0
STORAGE_DIR=storage
```

Defaults use 1200-character chunks, 220-character overlap, and 7 retrieved chunks per answer. This keeps citations page-specific while still giving the chat model enough context.

## Run With Docker

```bash
docker compose up --build
```

Open `http://localhost:8000`.

## Run Locally On Windows Or Linux

Start infrastructure:

```bash
docker compose up qdrant valkey
```

Install dependencies and run the API:

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn docmind.main:app --reload
```

Start a worker in another terminal:

```bash
.venv\Scripts\activate
rq worker docmind --url redis://localhost:6379/0
```

On Linux/macOS, activate with `source .venv/bin/activate`.

## API

- `GET /api/health` checks the backend.
- `POST /api/documents` uploads one or more PDF files and queues indexing.
- `GET /api/documents` lists document status.
- `POST /api/chat` queues a grounded answer.
- `GET /api/jobs/{job_id}` polls indexing or chat work.
- `GET /api/documents/{document_id}/file` streams the original PDF for citation viewing.

## Assumptions

- This is a practical single-user local app. The document registry uses `storage/documents.json`; Qdrant remains the retrieval store.
- Scanned PDFs are not OCRed. PDFs need extractable text for indexing.
- OpenRouter model names are configurable because free model availability can change.
- Existing `rag` and `rag_queue` scripts are preserved as compatibility wrappers around the new app.
