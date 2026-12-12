# PaperScope

An AI-powered workspace for organizing research papers and asking context-aware
questions about them. PaperScope combines a **FastAPI backend** (Python,
LangGraph, Chroma, Ollama) with a **Next.js/TypeScript/Tailwind frontend**.

This lives entirely in its own folder, separate from your original
`app.py` / `streamlit_app.py` project. Nothing in the old project was
touched — it still runs exactly as it did before.

## What changed vs. the original prototype

| Problem in v1 | Fix in v2 |
|---|---|
| `app.py` imported `fitz` but never ingested a PDF — it couldn't run standalone | Single backend now serves both a library UI and the chat; there's no second, broken entry point |
| Streamlit version used an **in-memory** Chroma client — nothing survived a restart | Every paper is persisted to disk (`backend/chroma_db/`) under its own collection, keyed by a UUID, and tracked in a small SQLite catalog |
| Only one paper at a time, no way to keep several papers around | `/api/papers` + the library page: upload many papers, they all stay listed, click into any of them |
| No conversation memory — every question was answered in isolation | Every question and answer is persisted per paper in SQLite, so leaving a chat and coming back — even after a backend restart — shows the same conversation, until you hit "Clear conversation." A small LLM step also rewrites follow-ups ("what about section 4?") into standalone search queries before retrieval, and the writer agent sees recent turns too |
| No `requirements.txt`, install command was just pasted in the README | `backend/requirements.txt` with pinned versions |
| "100%" accuracy claims | Removed — see *Known limitations* below |

## Architecture

```
paperscope-ai/
├── backend/
│   ├── main.py            # FastAPI app: /api/papers, /api/chat, /api/health
│   ├── graph.py            # LangGraph: researcher agent -> writer agent
│   ├── pdf_processor.py    # PDF -> chunks, stored PDF, and Chroma collection
│   ├── db.py                # SQLite catalog of uploaded papers
│   ├── requirements.txt
│   └── chroma_db/           # created at runtime, gitignored
└── frontend/
    ├── app/
    │   ├── page.tsx                  # library: catalog grid + upload
    │   └── chat/[paperId]/page.tsx   # chat view for one paper
    ├── components/
    ├── lib/api.ts            # fetch wrappers around the backend
    └── ...
```

Chat history is persisted server-side per paper, in the same SQLite catalog
as the paper metadata (`chat_messages` table). Revisiting a paper's chat —
even in a new tab or after a backend restart — reloads the full
conversation. Use the "Clear conversation" button in the chat view to wipe
a paper's history explicitly; there's no automatic expiry.

Original uploaded PDFs are stored in `backend/papers/` and served through
`/api/papers/{paper_id}/file` for the in-app reader. Chat responses include
the retrieved page sources; those citation markers and page references are
persisted with assistant messages so they remain available when reopening a chat.

## Setup

### 1. Backend

```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\Activate.ps1
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt

# make sure Ollama is running and models are pulled
ollama pull llama3.2
ollama pull nomic-embed-text

uvicorn main:app --reload --port 8000
```

The API is now live at `http://localhost:8000` (docs at `/docs`).

### 2. Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. Upload a PDF from the library page, wait for
indexing to finish, then click into it to chat.

## Known limitations (being upfront, not overselling)

- Answer quality depends on `llama3.2` running locally — it's a small
  model and will occasionally miss nuance a larger model wouldn't, especially
  on tables, figures, or multi-hop questions across sections.
- Retrieval is still similarity search over chunks (no reranking yet) — good
  for most questions, imperfect for very long or structurally complex papers.
- No auth — this is built for local, single-user use, same as the original.
- The "condense question" rewrite step adds one extra local LLM call for any
  follow-up question, so multi-turn chats are slightly slower than the first
  question in a conversation.

## Suggested next steps if you want to keep pushing this

- Add MMR (`vectorstore.max_marginal_relevance_search`) instead of plain
  similarity search to reduce redundant chunks in `context`.
- Add a reranker (e.g. a cross-encoder) between retrieval and the writer
  agent for higher-precision answers on long papers.
- Stream the writer agent's response token-by-token to the frontend
  instead of waiting for the full answer.

  ### To restart the project
    ### Terminal 1
        ollama pull llama3.2
        ollama pull nomic-embed-text
    ### Terminal 2
        cd backend
        python -m venv .venv
        \venv\Scripts\Activate.ps1
        pip install -r requirements.txt
        uvicorn main:app --reload --port 8000
  ### Terminal 3
        cd frontend
        npm install
        npm run dev
