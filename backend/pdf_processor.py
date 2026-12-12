"""
Turns an uploaded PDF into a persistent, per-paper Chroma collection.

Kept close to the logic that was already working in the Streamlit
prototype (sort=True text extraction, real PDF metadata for title/author),
with one change: the vectorstore is now persisted to disk under a
paper-specific collection name, so a paper only needs to be indexed once
and survives backend restarts -- that's what makes a "library" possible.
"""
import os
import re
import fitz  # PyMuPDF
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_ollama import OllamaEmbeddings

CHROMA_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")
PAPER_FILES_DIR = os.path.join(os.path.dirname(__file__), "papers")
EMBED_MODEL = "nomic-embed-text"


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


def _clean_author(author: str) -> str:
    without_emails = re.sub(
        r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b",
        "",
        author,
        flags=re.IGNORECASE,
    )
    without_empty_brackets = re.sub(r"<\s*>|\(\s*\)", "", without_emails)
    normalized_separators = re.sub(r"\s*([,;|])\s*", r"\1 ", without_empty_brackets)
    return re.sub(r"\s+", " ", normalized_separators).strip(" \t,;|")


def _extract_title_from_page(page, filename: str) -> str:
    text_lines = []
    font_lines = []
    page_data = page.get_text("dict", sort=True)

    for block in page_data.get("blocks", []):
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            spans = [
                span
                for span in line.get("spans", [])
                if str(span.get("text", "")).strip()
            ]
            if not spans:
                continue
            text = "".join(str(span.get("text", "")) for span in spans).strip()
            if not text:
                continue
            text_lines.append(text)
            font_sizes = [float(span.get("size", 0)) for span in spans]
            font_lines.append((text, max(font_sizes)))

    if font_lines:
        largest_font = max(size for _, size in font_lines)
        largest_text = " ".join(
            text for text, size in font_lines if largest_font - size <= 0.5
        ).strip()
        if largest_text:
            return largest_text[:200]

    first_line = next(
        (
            line.strip()
            for line in page.get_text("text", sort=True).splitlines()
            if line.strip()
        ),
        "",
    )
    if not first_line and text_lines:
        first_line = text_lines[0]
    return (first_line or os.path.splitext(filename)[0])[:200]


def process_pdf(file_bytes: bytes, filename: str, paper_id: str) -> dict:
    """Extract, chunk, embed and persist a single PDF.

    Returns a small summary dict used to populate the catalog row.
    """
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    documents = []
    for page_num, page in enumerate(doc):
        # sort=True reorders text blocks top-to-bottom / left-to-right,
        # which matters a lot for 2-column IEEE/ACM-style papers -- without
        # it, the title/author block on page 1 comes out interleaved with
        # both columns of body text.
        text = page.get_text("text", sort=True)
        if text.strip():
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
    author = _clean_author(str(pdf_meta.get("author") or ""))
    if not title:
        title = (
            _extract_title_from_page(doc[0], filename)
            if num_pages
            else os.path.splitext(filename)[0]
        )
    doc.close()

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
