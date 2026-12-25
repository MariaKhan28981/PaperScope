# PaperScope

A local-first research workspace for reading papers alongside an AI chat with clickable page citations.

## Screenshots

| Paper library | Reading and chat |
|---|---|
| ![Paper library](docs/screenshots/library.jpeg) | ![PDF reader with chat citations](docs/screenshots/chat-citations.png) |

![Chat with suggested prompts](docs/screenshots/chat-empty.png)

## Features

- Upload, search, and organize papers.
- Ask questions about a paper and jump to cited PDF pages.
- Keep conversations saved locally.
- Retrieve paper content using local embeddings and language models.

## Evaluation

On 45 answerable questions across five papers, the mean answer score was **0.67**. At least one answer-containing page appeared in the retrieved sources for 40 questions (89%). A single LLM grader produced these scores; they have not been independently verified.

See the [detailed results](eval/Results.md), [questions](eval/dataset.json), and [grades](eval/manual_grades.csv).

## Run locally

Requirements: Python 3.10+, Node.js 18.17+, and [Ollama](https://ollama.com/).

Download the models:

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

Start the backend from the project root (PowerShell):

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

In another terminal, start the frontend:

```powershell
cd frontend
Copy-Item .env.local.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The API runs at [http://localhost:8000](http://localhost:8000).

## Stack

Next.js, React, TypeScript, FastAPI, LangGraph, SQLite, Chroma, and Ollama.
