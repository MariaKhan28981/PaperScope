import os
import uuid
from datetime import datetime, timezone
from typing import List
from urllib.request import urlopen
from urllib.error import URLError

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

import db
import pdf_processor
from graph import get_graph, retrieve

app = FastAPI(title="PaperScope AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

db.init_db()


class ChatRequest(BaseModel):
    paper_id: str
    question: str


class ChatResponse(BaseModel):
    answer: str
    sources: List[int]


@app.get("/api/health")
def health():
    ollama_ok = True
    try:
        urlopen("http://localhost:11434/api/tags", timeout=2)
    except URLError:
        ollama_ok = False
    return {"status": "ok", "ollama_reachable": ollama_ok}


@app.get("/api/papers")
def list_papers():
    return [
        {**paper, "file_available": os.path.isfile(pdf_processor.get_pdf_path(paper["id"]))}
        for paper in db.list_papers()
    ]


@app.post("/api/papers/upload")
async def upload_paper(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    paper_id = uuid.uuid4().hex

    try:
        pdf_processor.store_pdf(file_bytes, paper_id)
        summary = pdf_processor.process_pdf(file_bytes, file.filename, paper_id)
        uploaded_at = datetime.now(timezone.utc).isoformat()
        db.insert_paper(
            paper_id=paper_id,
            filename=file.filename,
            title=summary["title"],
            author=summary["author"],
            num_chunks=summary["num_chunks"],
            num_pages=summary["num_pages"],
            uploaded_at=uploaded_at,
        )
    except Exception as e:
        pdf_processor.delete_pdf(paper_id)
        pdf_processor.delete_vectorstore(paper_id)
        raise HTTPException(status_code=500, detail=f"Failed to process PDF: {e}")

    paper = db.get_paper(paper_id)
    return {**paper, "file_available": True}


@app.delete("/api/papers/{paper_id}")
def delete_paper(paper_id: str):
    paper = db.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found.")
    pdf_processor.delete_vectorstore(paper_id)
    pdf_processor.delete_pdf(paper_id)
    db.delete_paper(paper_id)
    return {"deleted": paper_id}


@app.get("/api/papers/{paper_id}/file")
def get_paper_file(paper_id: str):
    if not db.get_paper(paper_id):
        raise HTTPException(status_code=404, detail="Paper not found.")
    pdf_path = pdf_processor.get_pdf_path(paper_id)
    if not os.path.isfile(pdf_path):
        raise HTTPException(status_code=404, detail="The original PDF is unavailable.")
    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        headers={"Content-Disposition": "inline"},
    )


@app.get("/api/papers/{paper_id}/messages")
def get_messages(paper_id: str):
    paper = db.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found.")
    return db.list_messages(paper_id)


@app.delete("/api/papers/{paper_id}/messages")
def clear_messages(paper_id: str):
    paper = db.get_paper(paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found.")
    db.clear_messages(paper_id)
    return {"cleared": paper_id}


@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest) -> ChatResponse:
    paper = db.get_paper(req.paper_id)
    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found.")

    # History is read from the database, not trusted from the client, so
    # the conversation a user sees is always exactly what's been persisted
    # for this paper -- switching devices or tabs would see the same thing.
    prior_history = [
        {"role": m["role"], "content": m["content"]} for m in db.list_messages(req.paper_id)
    ]

    graph = get_graph()
    inputs = {
        "paper_id": req.paper_id,
        "question": req.question,
        "chat_history": prior_history,
        "paper_meta": {"title": paper["title"], "author": paper["author"]},
        "search_query": "",
        "context": "",
        "answer": "",
        "sources": [],
    }
    try:
        output = graph.invoke(inputs)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to answer question: {e}")

    now = datetime.now(timezone.utc).isoformat()
    db.insert_message(req.paper_id, "user", req.question, now)
    sources = sorted(set(output.get("sources", [])))
    db.insert_message(req.paper_id, "assistant", output["answer"], now, sources)

    return ChatResponse(answer=output["answer"], sources=sources)
