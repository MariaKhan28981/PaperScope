 # PaperScope

**A local-first research workspace: read a paper beside a chat that cites the exact pages its answers came from.**

![Next.js](https://img.shields.io/badge/Next.js-14-black)
![FastAPI](https://img.shields.io/badge/FastAPI-009688)
![LangGraph](https://img.shields.io/badge/LangGraph-agents-1C3C3C)
![Ollama](https://img.shields.io/badge/Ollama-local%20LLM-blue)

![PaperScope library](docs/screenshots/library.jpg)

![PDF reader beside a chat with page citations](docs/screenshots/chat-citations.png)

## Why I built this

Reading a paper with an AI assistant usually means switching between a PDF and a chat window, with no easy way to check what the model says. PaperScope keeps the paper and the conversation side by side, and every answer shows the pages it was drawn from, so claims can be checked in one click. Everything runs locally: no API keys, no uploads to third parties.

## Features

- **Local paper library:** upload PDFs, search and sort your collection, and resume the last-opened paper.
- **Two-pane reading workspace:** view the PDF beside the chat on desktop; switch between Paper and Chat tabs on smaller screens.
- **Page citations:** every answer lists the pages it was retrieved from, as clickable chips that jump the PDF viewer to that page.
- **Persistent conversations:** messages and citation pages are stored per paper in SQLite and restored when you return, even after a backend restart.
- **Local RAG pipeline:** PDF text is extracted, split into chunks, embedded, and retrieved from a per-paper Chroma collection.
- **Paper metadata:** PDF title and author metadata are used when available; missing titles are recovered from first-page typography or text.

![Empty chat state with suggested prompts](docs/screenshots/chat-empty.png)

## How it works

```text
Browser (Next.js)
      |  REST / multipart upload
      v
FastAPI backend
  |-- SQLite: paper catalog + chat history
  |-- PDF processor: PyMuPDF -> chunks -> embeddings -> per-paper Chroma collection
  '-- LangGraph: Researcher node -> Writer node
```

1. The backend stores the uploaded PDF locally and extracts its text and metadata.
2. Text is split into chunks and embedded into a persistent Chroma collection for that paper. Paper metadata and chat history are stored in SQLite.
3. For a question, the researcher node retrieves relevant chunks. For follow-ups, it first rewrites the question into a standalone query using recent conversation history.
4. The writer node answers from the retrieved paper context. The API returns the answer with the unique, sorted page numbers of the retrieved chunks, which the UI renders as PDF navigation chips.

## Design decisions

- **One Chroma collection per paper**, keyed by a UUID. Papers never mix in retrieval, and two files with the same name can't collide.
- **Chunks of 1000 characters with 200 overlap.** Large enough to keep a coherent passage, small enough for precise retrieval; the overlap preserves context across chunk boundaries.
- **Server-owned chat history.** The frontend sends only the paper ID and question; the backend loads the stored conversation, so the browser is never the source of truth.
- **Follow-up query rewriting.** A question like "what about the results?" is rewritten into a standalone search query before retrieval, which helps multi-turn retrieval at the cost of one extra local model call.
- **Page chips come from retrieval metadata, not from model text,** so the model cannot invent a page number. They list the pages that were retrieved, which is not the same as the pages that support each claim (see Evaluation).
- **Synchronous indexing.** Upload waits until extraction and embedding finish. This keeps the system simple for a single-user local tool; a job queue would be the next step for larger files.

## Evaluation

PaperScope was evaluated on **49 hand-written questions over 5 papers** (45 answerable, 4 deliberately unanswerable). The papers cover finance ML, medical-imaging security and wireless communications, and range from 5 to 74 pages. Each answerable question has a reference answer and the PDF pages that contain it.

Every question was asked in the app itself, as a user would, in one continuous conversation per paper. Each answer was graded 1 (correct), 0.5 (partly correct) or 0 (wrong) against its reference answer by an LLM grader (Claude). The grades have not been independently verified, so the full grading, with a reason for each one, is in [`eval/manual_grades.csv`](eval/manual_grades.csv) for anyone to check.

| | questions | mean score | correct | partly correct | wrong |
|---|---|---|---|---|---|
| All papers | 45 | **0.67** | 23 (51%) | 14 (31%) | 8 (18%) |

By paper: Liu 0.78, Cohen 0.78, 6G survey 0.78, CNN-BiLSTM 0.61, CT-GAN 0.39. By question type: metadata 1.00, numeric 0.80, factual 0.69, method 0.69, multi-page 0.58, table 0.42.

**Retrieval.** The pages shown as sources included at least one page containing the answer for 40 of 45 questions (89%), and on average 84% of the pages containing the answer.

**Unanswerable questions.** The app refused all 4 (each was asked once, so refusal stability is untested).

**What the errors show.** Of the 22 answers that were not fully correct, 18 occurred even though a page containing the answer was among the retrieved sources. The model then said the information was missing, mixed up near-identical tables, or added claims the paper does not make. So search quality alone does not explain the errors. The most serious failures are confident wrong statements with a page citation, for example saying a review paper ran its own experiments.

Details, per-paper tables and failure analysis are in [`eval/RESULTS.md`](eval/RESULTS.md). The questions, reference answers and gold pages are in [`eval/dataset.json`](eval/dataset.json).

## Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js 14 App Router, React 18, TypeScript, Tailwind CSS |
| Backend | FastAPI, Python, LangGraph |
| PDF processing | PyMuPDF |
| Storage and retrieval | SQLite, Chroma |
| Local models | Ollama: `llama3.2` (answers), `nomic-embed-text` (embeddings) |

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

eval/
  dataset.json        49 questions with reference answers and gold pages
  manual_grades.csv   Grade and reason for every answer
  RESULTS.md          Detailed results and error analysis

docs/screenshots/     README images
```

## Run locally

### Prerequisites

- Python 3.10+ and Node.js 18.17+ (with npm)
- [Ollama](https://ollama.com/) installed and running
- A few GB of free disk space and RAM for the local models

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

The first upload and first question are slower while the models load. Indexing time grows with PDF length.

### Start the backend

From the project root:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

<details>
<summary>macOS / Linux</summary>

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

</details>

The API is available at `http://localhost:8000`; interactive documentation is at `http://localhost:8000/docs`.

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

`NEXT_PUBLIC_API_URL` defaults to `http://localhost:8000`; set it in `frontend/.env.local` if the backend runs elsewhere.

### Troubleshooting

| Symptom | Fix |
|---|---|
| Library shows "Ollama offline" | Start Ollama (`ollama serve` or the desktop app) and reload. It should listen on `localhost:11434`. |
| Upload or chat fails with a model error | Run `ollama pull llama3.2` and `ollama pull nomic-embed-text`, then retry. |
| Port 8000 or 3000 already in use | Stop the other process, or run with another port (`--port 8001`, `npm run dev -- -p 3001`) and update `NEXT_PUBLIC_API_URL`. |
| Frontend can't reach the backend | Confirm the backend is running and CORS allows `http://localhost:3000`. |
| A PDF shows no text or poor answers | The file may be an image-only scan. Text extraction does not perform OCR. |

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

## Limitations

- This is a local, single-user application; it does not include authentication.
- Answer quality depends on the locally run `llama3.2` model, a small model that can miss nuance. In the evaluation it sometimes claimed information was missing when the page was retrieved, and mixed up near-identical tables.
- Source chips show which pages were retrieved, not which pages support each claim. They are also shown under "cannot find the answer" replies.
- Retrieval uses plain similarity search without reranking. It sometimes retrieves a paper's reference list instead of the relevant section.
- Text extraction does not perform OCR; image-only scans, figures, and some tables may not be represented well in answers.
- The evaluation is small (45 answerable questions), was run once per question, and was graded by a single LLM grader. It is a baseline, not a benchmark.
- Answers are not streamed, and follow-up questions require an additional local model call to rewrite the query.

## Roadmap

- Fix prompt artefacts seen in the evaluation (leaked source tags, repeated answers to earlier questions) and test a larger context window for the writer
- Exclude reference lists from the index, then compare maximal marginal relevance, hybrid (BM25 + vector) search and reranking on the same evaluation questions
- Hide source chips on refusals
- OCR fallback for scanned pages
- Streaming responses and highlighting the cited text inside the PDF viewer

## License

MIT. See [LICENSE](LICENSE).