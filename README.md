# PaperScope

PaperScope is a local research workspace for reading papers and asking questions grounded in their contents. Upload a PDF, read it beside the conversation, and follow each answer's page citations back to the source.

## Features

- **Local paper library:** upload PDFs, search and sort your collection, and resume the last-opened paper.
- **Two-pane reading workspace:** view the PDF beside the chat on desktop; switch between Paper and Chat tabs on smaller screens.
- **Verifiable answers:** assistant replies include clickable page citations that jump the PDF viewer to the cited page.
- **Persistent conversations:** messages and citation pages are stored per paper in SQLite and restored when you return.
- **Local RAG pipeline:** PDF text is extracted, split into chunks, embedded, and retrieved from a per-paper Chroma collection.
- **Paper metadata:** use PDF title and author metadata when available; missing titles are recovered from first-page typography or text.

## Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js 14 App Router, React 18, TypeScript, Tailwind CSS |
| Backend | FastAPI, Python, LangGraph |
| PDF processing | PyMuPDF |
| Storage and retrieval | SQLite, Chroma |
| Local models | Ollama: `llama3.2` and `nomic-embed-text` |

## How it works

1. The backend stores the uploaded PDF locally and extracts its text and metadata.
2. Text is split into chunks and embedded into a persistent Chroma collection for that paper. Paper metadata and chat history are stored in SQLite.
3. For a question, the researcher node retrieves relevant chunks. If needed, it rewrites a follow-up question using recent conversation history.
4. The writer node answers from the retrieved paper context. The API returns the answer with unique, sorted page numbers, which the UI renders as PDF navigation chips.

## Project layout

```text
backend/
  main.py             FastAPI routes and application setup
  graph.py            LangGraph retrieval and answer generation
  pdf_processor.py    PDF storage, text extraction, chunking, and Chroma
  db.py               SQLite paper catalog and chat history
  papers/             Uploaded PDFs, created at runtime
  chroma_db/          Per-paper vector collections, created at runtime
  papers_catalog.db   SQLite database, created at runtime

frontend/
  app/
    page.tsx                  Paper library
    chat/[paperId]/page.tsx   PDF and chat workspace
  components/                 Library, chat, and PDF viewer UI
  lib/api.ts                  Backend request helpers
  lib/types.ts                Shared frontend API types
```

## Run locally

### Prerequisites

- Python and Node.js/npm
- [Ollama](https://ollama.com/) installed and running
- The local models used by the backend:

```powershell
ollama pull llama3.2
ollama pull nomic-embed-text
```

### Start the backend

In a terminal from the project root:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The API is available at `http://localhost:8000`; interactive API documentation is at `http://localhost:8000/docs`.

### Start the frontend

In a second terminal:

```powershell
cd frontend
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

On macOS or Linux, use `cp .env.local.example .env.local` instead of `Copy-Item`.
Open `http://localhost:3000`, upload a PDF, wait for indexing, then open the paper to read and chat.

`NEXT_PUBLIC_API_URL` defaults to `http://localhost:8000`; set it in `frontend/.env.local` if the backend is hosted elsewhere.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Check backend and Ollama status |
| `GET` | `/api/papers` | List papers in the library |
| `POST` | `/api/papers/upload` | Upload and index a PDF |
| `DELETE` | `/api/papers/{paper_id}` | Delete a paper, its PDF, vectors, and chat |
| `GET` | `/api/papers/{paper_id}/file` | Serve the original PDF |
| `GET` | `/api/papers/{paper_id}/messages` | Load saved conversation messages |
| `DELETE` | `/api/papers/{paper_id}/messages` | Clear a paper's conversation |
| `POST` | `/api/chat` | Ask a question and receive an answer with source page numbers |

The chat request body is `{"paper_id": "...", "question": "..."}`. A successful response has the shape `{"answer": "...", "sources": [3, 7]}`.

## Quality checks

From `frontend/`:

```powershell
npm run lint
npm run build
```

## Limitations

- This is a local, single-user application; it does not include authentication.
- Answer quality depends on the locally run `llama3.2` model.
- Retrieval currently uses similarity search without reranking, so results can miss nuance in long or structurally complex papers.
- Text extraction does not perform OCR; image-only scans, figures, and some tables may not be represented well in answers.
- Follow-up questions require an additional local model call to rewrite the query.
