<h1 align="center">PaperScope</h1>

<p align="center">
  <b>Read a paper beside a chat that cites the exact pages its answers come from.</b><br>
  Local-first: no API keys, and your PDFs never leave your machine.
</p>

<p align="center">
  <img alt="Next.js 14" src="https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=nextdotjs">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white">
  <img alt="LangGraph" src="https://img.shields.io/badge/LangGraph-agents-1C3C3C?style=flat-square">
  <img alt="Ollama" src="https://img.shields.io/badge/Ollama-local%20LLM-2563eb?style=flat-square">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-green?style=flat-square">
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#evaluation">Evaluation</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#limitations">Limitations</a>
</p>

![PDF reader beside a chat with clickable page citations](docs/screenshots/chat-citations.png)

## Why I built this

Reading a paper with an AI assistant usually means switching between a PDF and a chat window, with no easy way to check what the model says. PaperScope keeps the two side by side. Every answer lists the pages it was drawn from, and clicking a page jumps the PDF to it, so claims can be checked in one click.

## Features

- **Paper library:** upload PDFs, search and sort your collection, and resume the last paper you opened.
- **Two-pane reader:** the PDF beside the chat on desktop, with Paper and Chat tabs on small screens.
- **Page citations:** each answer shows clickable page chips that scroll the PDF to that page.
- **Saved conversations:** chats are stored per paper in SQLite and restored when you return, even after a restart.
- **Local retrieval pipeline:** text is extracted, chunked, embedded and searched in a per-paper Chroma collection, with answers written by a local model.
- **Smart titles:** uses the PDF's own title and author when present, and recovers a missing title from the first page.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/library.jpeg" alt="Paper library"></td>
    <td width="50%"><img src="docs/screenshots/chat-empty.png" alt="Chat with suggested prompts"></td>
  </tr>
  <tr>
    <td align="center"><sub>Paper library</sub></td>
    <td align="center"><sub>Chat with suggested prompts</sub></td>
  </tr>
</table>

## Architecture

1. **Upload:** the frontend sends a PDF to the FastAPI backend, which stores it and extracts the text and metadata with PyMuPDF.
2. **Index:** the text is split into 1000-character chunks (200 overlap), embedded with `nomic-embed-text` and saved in a Chroma collection for that paper. The paper record is saved in SQLite.
3. **Ask:** the researcher step retrieves the most relevant chunks. For a follow-up, it first rewrites the question into a standalone search query using the recent conversation.
4. **Answer:** the writer step (`llama3.2`) answers from the retrieved text. The API returns the answer plus the page numbers of the retrieved chunks, shown as chips next to the PDF.

<p align="center">
  <img src="docs/architecture.png" alt="PaperScope architecture diagram" width="560"><br>
  <sub>Component diagram generated with <a href="https://gitdiagram.com">GitDiagram</a>.</sub>
</p>

| Area | Technologies |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS |
| Backend | FastAPI, LangGraph, PyMuPDF |
| Storage and retrieval | SQLite, Chroma |
| Local models | Ollama: `llama3.2` (answers), `nomic-embed-text` (embeddings) |

**Design decisions**

- **One Chroma collection per paper,** named by a UUID, so papers never mix and same-named files can't collide.
- **Chat history lives on the server.** The browser sends only the paper ID and question, so it is never the source of truth.
- **Page chips come from retrieval metadata, not model text,** so the model cannot invent a page number. They show the pages that were retrieved, which is not the same as the pages that support each claim (see Evaluation).
- **Indexing is synchronous.** Simple and fine for a single-user local tool; a job queue would be the next step for large files.

## Evaluation

I tested PaperScope on **49 hand-written questions over 5 papers** (45 answerable, 4 deliberately unanswerable), covering finance ML, medical-imaging security and wireless communications, from 5 to 74 pages. Every question was asked in the app itself and the answer graded against a reference answer: 1 (correct), 0.5 (partly correct) or 0 (wrong).

| Mean score | Fully correct | Partly correct | Wrong | Answer page among sources | Unanswerable refused |
|---|---|---|---|---|---|
| **0.67** | 23 / 45 | 14 / 45 | 8 / 45 | 40 / 45 (89%) | 4 / 4 |

**Main finding:** of the 22 answers that were not fully correct, 18 were produced even though a page containing the answer was among the retrieved sources. The model then said the information was missing, mixed up near-identical tables, or stated something the paper does not say. So better search alone would not fix most errors; the answer-writing step needs work too. Table questions were the weakest type (0.42), and the worst failures were confident wrong statements with a page citation.

The grades were assigned by one LLM grader and have **not** been independently verified, so every grade and its reason is in [`eval/manual_grades.csv`](eval/manual_grades.csv). Method, per-paper tables and the error analysis are in [`eval/Results.md`](eval/Results.md); the questions are in [`eval/dataset.json`](eval/dataset.json).

## Run locally

**You need:** Python 3.10+, Node.js 18.17+, and [Ollama](https://ollama.com/) running, with a few GB of free disk space and RAM for the models.

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

**1. Backend** (from the project root, PowerShell):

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

**2. Frontend** (second terminal):

```powershell
cd frontend
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

On macOS or Linux use `cp .env.local.example .env.local`. Then open [http://localhost:3000](http://localhost:3000), upload a PDF, wait for indexing, and open the paper to chat. The API runs at [http://localhost:8000](http://localhost:8000) (interactive docs at `/docs`). If your backend runs elsewhere, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local`.

The first upload and first question are slower while the models load.

<details>
<summary>Troubleshooting</summary>

| Symptom | Fix |
|---|---|
| Library shows "Ollama offline" | Start Ollama (`ollama serve` or the desktop app); it should listen on `localhost:11434`. |
| Upload or chat fails with a model error | Run both `ollama pull` commands above and retry. |
| Port 8000 or 3000 already in use | Stop the other process, or use another port (`--port 8001`, `npm run dev -- -p 3001`) and update `NEXT_PUBLIC_API_URL`. |
| Frontend can't reach the backend | Check the backend is running and CORS allows `http://localhost:3000`. |
| A PDF gives poor or empty answers | It may be an image-only scan. There is no OCR yet. |

</details>

<details>
<summary>API overview</summary>

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Backend and Ollama status |
| `GET` | `/api/papers` | List papers |
| `POST` | `/api/papers/upload` | Upload and index a PDF |
| `DELETE` | `/api/papers/{paper_id}` | Delete a paper, its PDF, vectors and chat |
| `GET` | `/api/papers/{paper_id}/file` | Serve the original PDF |
| `GET` | `/api/papers/{paper_id}/messages` | Load saved messages |
| `DELETE` | `/api/papers/{paper_id}/messages` | Clear the conversation |
| `POST` | `/api/chat` | Ask a question; returns `{"answer": "...", "sources": [3, 7]}` |

</details>

<details>
<summary>Project layout</summary>

```text
backend/
  main.py             FastAPI routes and app setup
  graph.py            LangGraph retrieval and answer generation
  pdf_processor.py    PDF storage, text extraction, chunking, Chroma
  db.py               SQLite paper catalog and chat history
frontend/
  app/page.tsx                  Paper library
  app/chat/[paperId]/page.tsx   PDF and chat workspace
  components/                   Library, chat and PDF viewer UI
  lib/                          API helpers and shared types
eval/                 Questions, grades and results
docs/                 Screenshots and architecture diagram
```

</details>

## Limitations

- Single-user and local; there is no authentication.
- Answer quality depends on `llama3.2`, a small model. In the evaluation it sometimes claimed information was missing when the page had been retrieved, and mixed up similar tables.
- Source chips show retrieved pages, not the pages that support each claim, and they also appear under "cannot find the answer" replies.
- Retrieval is plain similarity search and sometimes returns a paper's reference list instead of the relevant section.
- No OCR: image-only scans, figures and some tables are not represented well.
- The evaluation is small (45 answerable questions), was run once, and was graded by a single LLM. Treat it as a baseline, not a benchmark.

## Roadmap

- [ ] Fix prompt artefacts seen in the evaluation and test a larger context window for the writer
- [ ] Exclude reference lists from the index; compare MMR, hybrid (BM25 + vector) search and reranking on the same questions
- [ ] Hide source chips on refusals
- [ ] OCR fallback for scanned pages
- [ ] Streaming answers and highlighting the cited text in the PDF

## License

MIT. See [LICENSE](LICENSE).