"""
Tiny SQLite catalog that tracks which papers exist in the library.

This is deliberately separate from Chroma: Chroma stores the *embeddings*
for a paper, this file stores the *facts about* a paper (its title, author,
chunk count, when it was uploaded) so the library page can list papers
instantly without touching the vector store at all.
"""
import sqlite3
import os
import json
from contextlib import contextmanager
from typing import List, Optional

DB_PATH = os.path.join(os.path.dirname(__file__), "papers_catalog.db")


def init_db():
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS papers (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                title TEXT,
                author TEXT,
                num_chunks INTEGER NOT NULL,
                num_pages INTEGER NOT NULL,
                uploaded_at TEXT NOT NULL
            )
            """
        )
        # Chat history now lives here instead of only in browser state, so
        # leaving a paper's chat and coming back to it later (even after a
        # backend restart) shows the same conversation, until the user
        # explicitly clears it.
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS chat_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                paper_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                sources TEXT NOT NULL DEFAULT '[]',
                FOREIGN KEY (paper_id) REFERENCES papers(id)
            )
            """
        )
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(chat_messages)")}
        if "sources" not in columns:
            conn.execute(
                "ALTER TABLE chat_messages ADD COLUMN sources TEXT NOT NULL DEFAULT '[]'"
            )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_chat_messages_paper_id ON chat_messages(paper_id)"
        )


@contextmanager
def _connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def insert_paper(paper_id: str, filename: str, title: str, author: str,
                  num_chunks: int, num_pages: int, uploaded_at: str):
    with _connect() as conn:
        conn.execute(
            """INSERT INTO papers (id, filename, title, author, num_chunks, num_pages, uploaded_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (paper_id, filename, title, author, num_chunks, num_pages, uploaded_at),
        )


def list_papers():
    with _connect() as conn:
        rows = conn.execute("SELECT * FROM papers ORDER BY uploaded_at DESC").fetchall()
        return [dict(r) for r in rows]


def get_paper(paper_id: str) -> Optional[dict]:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM papers WHERE id = ?", (paper_id,)).fetchone()
        return dict(row) if row else None


def delete_paper(paper_id: str):
    with _connect() as conn:
        conn.execute("DELETE FROM papers WHERE id = ?", (paper_id,))
        conn.execute("DELETE FROM chat_messages WHERE paper_id = ?", (paper_id,))


def insert_message(
    paper_id: str,
    role: str,
    content: str,
    created_at: str,
    sources: Optional[List[int]] = None,
):
    with _connect() as conn:
        conn.execute(
            """INSERT INTO chat_messages (paper_id, role, content, created_at, sources)
               VALUES (?, ?, ?, ?, ?)""",
            (paper_id, role, content, created_at, json.dumps(sources or [])),
        )


def _source_pages(sources_json: str) -> List[int]:
    sources = json.loads(sources_json)
    if not isinstance(sources, list):
        return []

    pages = set()
    for source in sources:
        page = source.get("page") if isinstance(source, dict) else source
        if isinstance(page, bool):
            continue
        try:
            page_number = int(page)
        except (TypeError, ValueError):
            continue
        if page_number > 0:
            pages.add(page_number)
    return sorted(pages)


def list_messages(paper_id: str):
    with _connect() as conn:
        rows = conn.execute(
            "SELECT role, content, created_at, sources FROM chat_messages WHERE paper_id = ? ORDER BY id ASC",
            (paper_id,),
        ).fetchall()
        messages = []
        for row in rows:
            message = dict(row)
            message["sources"] = _source_pages(message["sources"])
            messages.append(message)
        return messages


def clear_messages(paper_id: str):
    with _connect() as conn:
        conn.execute("DELETE FROM chat_messages WHERE paper_id = ?", (paper_id,))
