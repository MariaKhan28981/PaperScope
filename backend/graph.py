"""
Two-node LangGraph pipeline: researcher -> writer.

Two changes from the original prototype:
1. Conversation-aware retrieval: when there is prior chat history, a short
   LLM call rewrites the follow-up question into a standalone search query
   first (e.g. "what about section 4?" -> "what does section 4 of <paper>
   cover?"), so pronouns and implicit references don't break retrieval.
2. The writer prompt is given the recent chat history directly, so answers
   can refer back to what was already discussed instead of treating every
   question as the first one.
"""
from typing import TypedDict, List, Dict, Any
from langchain_ollama import ChatOllama
from langgraph.graph import StateGraph, START, END

from pdf_processor import get_vectorstore

LLM_MODEL = "llama3.2"
MAX_HISTORY_TURNS = 6  # messages, not exchanges


class AgentState(TypedDict):
    paper_id: str
    question: str
    chat_history: List[Dict[str, str]]  # [{role: "user"|"assistant", content: str}]
    paper_meta: Dict[str, str]          # {title, author}
    search_query: str
    context: str
    answer: str
    sources: List[Dict[str, Any]]


def _condense_question(question: str, chat_history: List[Dict[str, str]]) -> str:
    if not chat_history:
        return question

    recent = chat_history[-MAX_HISTORY_TURNS:]
    history_text = "\n".join(f"{m['role']}: {m['content']}" for m in recent)

    llm = ChatOllama(model=LLM_MODEL, temperature=0.0)
    prompt = f"""Given the recent conversation and a follow-up question, rewrite the
follow-up as a standalone question that makes sense without the conversation.
Keep it short. Do not answer it, only rewrite it. If it is already standalone,
return it unchanged.

Conversation:
{history_text}

Follow-up question: {question}

Standalone question:"""
    result = llm.invoke(prompt)
    rewritten = result.content.strip().strip('"')
    return rewritten or question


def research_agent(state: AgentState):
    vectorstore = get_vectorstore(state["paper_id"])

    search_query = _condense_question(state["question"], state.get("chat_history", []))

    meta_context = ""
    meta = state.get("paper_meta") or {}
    if meta.get("title") or meta.get("author"):
        meta_context = "\n\n[DOCUMENT PROPERTIES FROM THE PDF FILE ITSELF]:\n"
        if meta.get("title"):
            meta_context += f"Title: {meta['title']}\n"
        if meta.get("author"):
            meta_context += f"Author(s): {meta['author']}\n"

    global_context = ""
    try:
        all_docs = vectorstore.get()
        if all_docs and all_docs.get("documents"):
            global_context = "\n\n[START OF PAPER — TITLE / ABSTRACT AREA]:\n" + "\n\n".join(
                all_docs["documents"][:5]
            )
    except Exception:
        pass

    docs = vectorstore.similarity_search(search_query, k=5)
    sources = []
    seen_pages = set()
    for doc in docs:
        page = doc.metadata.get("page")
        if page is None:
            continue
        try:
            page_number = int(page)
        except (TypeError, ValueError):
            continue
        if page_number not in seen_pages:
            seen_pages.add(page_number)
            sources.append(
                {
                    "page": page_number,
                    "source": str(doc.metadata.get("source", "Unknown")),
                }
            )

    specific_context = "\n\n[TARGETED SEARCH RESULTS RELEVANT TO THE QUESTION]:\n" + "\n\n".join(
        f"[Source: {d.metadata.get('source', 'Unknown')}, Page: {d.metadata.get('page', 'Unknown')}]\n{d.page_content}"
        for d in docs
    )

    return {
        "search_query": search_query,
        "context": f"{meta_context}{global_context}\n\n{specific_context}",
        "sources": sources,
    }


def writer_agent(state: AgentState):
    llm = ChatOllama(model=LLM_MODEL, temperature=0.1)

    recent_history = state.get("chat_history", [])[-MAX_HISTORY_TURNS:]
    history_text = ""
    if recent_history:
        history_text = "\n\nRecent conversation so far:\n" + "\n".join(
            f"{m['role']}: {m['content']}" for m in recent_history
        )

    prompt = f"""You are an expert academic research assistant.
Your goal is to answer the user's question with absolute precision using ONLY the provided research context.

CRITICAL INSTRUCTIONS:
- If a [DOCUMENT PROPERTIES FROM THE PDF FILE ITSELF] section is present, treat it as authoritative for title/author questions.
- For broad questions like "summarize the paper", synthesize across all provided sections rather than looking for one sentence that says "summary".
- Use the recent conversation only to understand what the user is referring to; answer using the research context, not by inventing continuity.
- Cite paper-specific factual claims with markers in exactly this form: [p. 3]. Only cite page numbers present in the targeted search results.
- State facts directly and naturally, as if you had simply read the paper. Never mention where in the context you found something (don't say "targeted search results", "metadata", or guess a page number unless one was explicitly given in a [Source: ..., Page: ...] tag).
- Do not guess or fabricate specifics. If the context truly lacks the information, respond with exactly: "I cannot find the answer in the provided documents." and nothing else.
{history_text}

User Question: {state['question']}
Research Paper Context:
{state['context']}

Final Academic Answer:"""

    response = llm.invoke(prompt)
    return {"answer": response.content}


def build_graph():
    workflow = StateGraph(AgentState)
    workflow.add_node("researcher", research_agent)
    workflow.add_node("writer", writer_agent)
    workflow.add_edge(START, "researcher")
    workflow.add_edge("researcher", "writer")
    workflow.add_edge("writer", END)
    return workflow.compile()


_graph = None


def get_graph():
    global _graph
    if _graph is None:
        _graph = build_graph()
    return _graph
