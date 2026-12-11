"""
Turns an uploaded PDF into a persistent, per-paper Chroma collection.

Kept close to the logic that was already working in the Streamlit
prototype (sort=True text extraction, real PDF metadata for title/author),
with one change: the vectorstore is now persisted to disk under a
paper-specific collection name, so a paper only needs to be indexed once
and survives backend restarts -- that's what makes a "library" possible.
"""
import os
import fitz  # PyMuPDF
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_ollama import OllamaEmbeddings

CHROMA_DIR = os.path.join(os.path.dirname(__file__), "chroma_db")
EMBED_MODEL = "nomic-embed-text"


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
    author = (pdf_meta.get("author") or "").strip()
    doc.close()

    if not title:
        # Fall back to the filename (without extension) so the library
        # never shows a blank card.
        title = os.path.splitext(filename)[0]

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
