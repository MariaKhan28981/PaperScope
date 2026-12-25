 PaperScope

**A local-first research workspace: read a paper beside a chat that points you back to its source pages.**

[![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688)](https://fastapi.tiangolo.com/)
[![LangGraph](https://img.shields.io/badge/LangGraph-agents-1C3C3C)](https://www.langchain.com/langgraph)
[![Ollama](https://img.shields.io/badge/Ollama-local%20models-blue)](https://ollama.com/)

## Screenshots

### Paper library

![PaperScope library](docs/screenshots/library.jpeg)

### Empty chat with suggested prompts

![Empty chat state with suggested prompts](docs/screenshots/chat-empty.png)

### PDF reader with page citations

![PDF reader beside a chat with page citations](docs/screenshots/chat-citations.png)

## Features

- **Local paper library:** upload PDFs, search and sort your collection, and resume the last-opened paper.
- **Resizable reading workspace:** view the PDF beside the chat and drag the divider on desktop; switch between Paper and Chat tabs on smaller screens.
- **Page navigation:** assistant replies can include clickable source-page chips that jump the PDF viewer to the corresponding page.
- **Persistent conversations:** messages and source-page lists are stored per paper in SQLite and restored when you return, including after a backend restart.
- **Local RAG pipeline:** PDF text is extracted, split into chunks, embedded locally, and retrieved from a per-paper Chroma collection.
- **Paper metadata:** PDF title and author metadata are used when available; missing titles are recovered from first-page typography or text.

## How it works

```text
Browser (Next.js)
      | REST / multipart upload
      v
FastAPI backend
  |-- SQLite: paper catalog + chat history
  |-- PDF processor: PyMuPDF -> chunks -> embeddings -> per-paper Chroma collection
  '-- LangGraph: researcher node -> writer node
```

1. The backend stores the uploaded PDF locally and extracts its text and metadata.
2. Text is split into 1,000-character chunks with 200 characters of overlap. Chunks are embedded with Ollama and stored in a persistent Chroma collection named with the paper's UUID. Paper metadata and chat history are stored in SQLite.
3. For a question, the researcher node retrieves up to five relevant chunks by similarity. For follow-ups, it first rewrites the question using up to the six most recent chat messages.
4. The writer node answers from the retrieved context and recent conversation. The API returns unique, sorted source-page numbers from retrieved chunk metadata; the UI renders these as page-navigation chips.

## Design decisions

- **One Chroma collection per paper**, keyed by a UUID, so papers do not mix in retrieval and duplicate filenames cannot collide.
- **Chunks of 1,000 characters with 200-character overlap** to balance passage coherence and retrieval precision.
- **Server-owned chat history.** The frontend sends the paper ID and question; the backend loads and persists the conversation in SQLite.
- **Follow-up query rewriting.** A follow-up question is rewritten into a standalone search query using recent history. This adds one local model call for follow-ups.
- **Source chips come from retrieval metadata.** Clickable page numbers are built from the pages attached to retrieved chunks, not from model-generated page numbers. They identify retrieved context, but do not guarantee that every answer claim is supported.
- **Synchronous indexing.** Upload waits for extraction and embedding to finish. This keeps the local single-user workflow simple; a job queue would be more suitable for larger deployments.

## Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js 14 App Router, React 18, TypeScript, Tailwind CSS |
| Backend | FastAPI, Python, LangGraph |
| PDF processing | PyMuPDF |
| Storage and retrieval | SQLite, Chroma |
| Local models | Ollama: `llama3.2` for answers and `nomic-embed-text` for embeddings |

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

docs/
  screenshots/                README screenshots
```

## Run locally

### Prerequisites

- Python 3.10 or newer (the repository does not currently declare a formal Python minimum).
- Node.js 18.17 or newer and npm.
- [Ollama](https://ollama.com/) installed and running.
- A few GB of free disk space for the local models; memory use depends on the selected models.

Download the models used by the backend:

```powershell
ollama pull llama3.2
ollama pull nomic-embed-text
```

The downloads require internet access. Once the models are available locally, PaperScope sends inference requests to the local Ollama service.

### Start the backend

From the project root, in a PowerShell terminal:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

On macOS or Linux, activate the environment with `source venv/bin/activate`.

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

Open `http://localhost:3000`, upload a PDF, wait for indexing, then open it to read and chat. `NEXT_PUBLIC_API_URL` defaults to `http://localhost:8000`; set it in `frontend/.env.local` if the backend runs at a different URL. Configuring a remote backend means requests and files are sent to that backend.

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

## Checks

From `frontend/`:

```powershell
npm run lint
npm run build
```

### Evaluation

Manual spot-checks were run across **5 papers** (including *Towards 6G wireless communication networks: vision, enabling technologies, and new paradigm shifts*, *Science China Information Sciences*, Vol. 64, 110301, Jan 2021) using four rubric checks:

- **Answer correctness:** Match against the paper text (`Pass` / `Partial` / `Fail`).
- **Faithfulness:** Claims stay grounded in retrieved pages without invented duplicates, garbled wording, or self-contradictions.
- **Citation accuracy:** Source-page chips align with the relevant section (accounting for PDF vs. article page offsets).
- **Abstention accuracy:** Refusing to invent details when an answer is absent from the paper.

Documented sample from the 6G survey audit (10 questions): **60% pass rate** (6 Pass, 2 Partial, 2 Fail), **70% weighted correctness**, **0.80/1.00 faithfulness**, **0.75/1.00 context recall**, and **1/1 abstention**. Per-paper scorecards for the remaining 4 papers are not yet committed in this repo.

## Limitations

- This is a local, single-user application; it does not include authentication.
- Answer quality depends on the locally run `llama3.2` model.
- Retrieval uses similarity search without reranking, so results can miss nuance in long or structurally complex papers.
- Text extraction does not perform OCR; image-only scans, figures, and some tables may not be represented well in answers.
- Source-page chips show where retrieved context came from, not that every answer claim is supported by those pages. Verify important claims in the PDF.
- Answers are not streamed, and follow-up questions require an additional local model call to rewrite the query.
- Evaluation is currently manual across 5 papers (with per-question scores committed only for the 10-question 6G survey audit), and citation page numbers can shift relative to article numbering.

## Roadmap

- Maximal marginal relevance or cross-encoder reranking for better retrieval.
- Streaming responses.
- Highlighting cited text inside the PDF viewer.
- Commit per-paper manual evaluation notes for all 5 tested papers, fix shifted PDF citation page numbering, and improve chunking for multi-item lists.