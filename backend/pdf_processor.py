"""
Turns an uploaded PDF into a persistent, per-paper Chroma collection.

Kept close to the logic that was already working in the Streamlit
prototype (sort=True text extraction, real PDF metadata for title/author),
with one change: the vectorstore is now persisted to disk under a
paper-specific collection name, so a paper only needs to be indexed once
and survives backend restarts -- that's what makes a "library" possible.
"""
import os
import json
import fitz  # PyMuPDF
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_ollama import OllamaEmbeddings
from langchain_ollama import ChatOllama

CHROMA_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")
PAPER_FILES_DIR = os.path.join(os.path.dirname(__file__), "papers")
EMBED_MODEL = "nomic-embed-text"
METADATA_MODEL = "llama3.2"


def store_pdf(file_bytes: bytes, paper_id: str) -> str:
    os.makedirs(PAPER_FILES_DIR, exist_ok=True)
    path = os.path.join(PAPER_FILES_DIR, f"{paper_id}.pdf")
    with open(path, "wb") as pdf_file:
        pdf_file.write(file_bytes)
    return path


def get_pdf_path(paper_id: str) -> str:
    return os.path.join(PAPER_FILES_DIR, f"{paper_id}.pdf")


def delete_pdf(paper_id: str):
    path = get_pdf_path(paper_id)
    if os.path.isfile(path):
        os.remove(path)


def _extract_metadata_from_cover_page(filename: str, cover_page_text: str) -> dict:
    """Use the first page to recover title and authors when PDF metadata is missing."""
    first_line = next(
        (line.strip() for line in cover_page_text.splitlines() if line.strip()),
        os.path.splitext(filename)[0],
    )

    fallback = {
        "title": first_line[:200],
        "author": "",
    }
    if not cover_page_text.strip():
        return fallback

    prompt = f"""Read the first page text of a research paper and extract its title and authors.
Return only valid JSON with this exact shape:
{{"title":"...", "author":"..."}}

- title: the full paper title, not a journal name, section label, conference name, or filename
- author: the author names separated by commas; use an empty string if no authors are visible
- Do not add explanations or markdown

First page text:
{cover_page_text[:6000]}
"""

    try:
        response = ChatOllama(model=METADATA_MODEL, temperature=0.0).invoke(prompt)
        raw = response.content.strip()
        if raw.startswith("```"):
            raw = raw.strip("`")
            if raw.lower().startswith("json"):
                raw = raw[4:].strip()
        extracted = json.loads(raw)
        title = str(extracted.get("title", "")).strip()
        author = str(extracted.get("author", "")).strip()
        if title:
            fallback["title"] = title[:200]
        if author:
            fallback["author"] = author[:500]
    except Exception:
        pass

    return fallback


def process_pdf(file_bytes: bytes, filename: str, paper_id: str) -> dict:
    """Extract, chunk, embed and persist a single PDF.

    Returns a small summary dict used to populate the catalog row.
    """
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    documents = []
    cover_page_text = ""

    for page_num, page in enumerate(doc):
        # sort=True reorders text blocks top-to-bottom / left-to-right,
        # which matters a lot for 2-column IEEE/ACM-style papers -- without
        # it, the title/author block on page 1 comes out interleaved with
        # both columns of body text.
        text = page.get_text("text", sort=True)
        if text.strip():
            if page_num == 0:
                cover_page_text = text
            documents.append(
                Document(
                    page_content=text,
                    metadata={
                        "page": page_num + 1,
                        "source": filename,
                        "is_cover_page": page_num == 0,
                    },
                )
            )

    num_pages = len(doc)

    # Real PDF document properties are far more reliable for title/author
    # than anything reconstructed from messy extracted text, when present.
    pdf_meta = doc.metadata or {}
    title = (pdf_meta.get("title") or "").strip()
    author = (pdf_meta.get("author") or "").strip()
    doc.close()

    if not title or not author:
        inferred = _extract_metadata_from_cover_page(filename, cover_page_text)
        if not title:
            title = inferred["title"]
        if not author:
            author = inferred["author"]

    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    chunks = text_splitter.split_documents(documents)

    embeddings = OllamaEmbeddings(model=EMBED_MODEL)

    # One collection per paper, named after its paper_id (a uuid assigned
    # by the caller) -- never derived from the filename, so two papers with
    # the same name can never collide, and persist_directory means this
    # survives a backend restart, unlike the original in-memory version.
    Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        collection_name=paper_id,
        persist_directory=CHROMA_DIR,
    )

    return {
        "title": title,
        "author": author,
        "num_chunks": len(chunks),
        "num_pages": num_pages,
    }


def get_vectorstore(paper_id: str) -> Chroma:
    embeddings = OllamaEmbeddings(model=EMBED_MODEL)
    return Chroma(
        persist_directory=CHROMA_DIR,
        collection_name=paper_id,
        embedding_function=embeddings,
    )


def delete_vectorstore(paper_id: str):
    import chromadb

    client = chromadb.PersistentClient(path=CHROMA_DIR)
    try:
        client.delete_collection(name=paper_id)
    except Exception:
        # Collection may already be gone -- deleting is idempotent from
        # the caller's point of view.
        pass
