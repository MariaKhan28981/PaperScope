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

import os
import re
RETRIEVAL_MODE = os.getenv("RETRIEVAL_MODE", "similarity")
RETRIEVAL_K = int(os.getenv("RETRIEVAL_K", "5"))
from typing import TypedDict, List, Dict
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
    sources: List[int]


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


def retrieve(paper_id: str, query: str, k: int = 5, mode: str = "similarity") -> list[dict]:
    """Retrieve page-labelled chunks from one paper."""
    vectorstore = get_vectorstore(paper_id)
    normalized_mode = mode.lower()

    if normalized_mode not in {"similarity", "mmr"}:
        raise ValueError(f"Unknown retrieval mode: {mode}")
    if normalized_mode == "mmr":
        docs = vectorstore.max_marginal_relevance_search(query, k=k, fetch_k=max(k * 4, 20))
        results = []
        for rank, doc in enumerate(docs):
            page = int(doc.metadata["page"]) if doc.metadata.get("page") is not None else 0
            results.append({"text": doc.page_content, "page": page, "score": 1.0 / (rank + 1)})
        return results

    docs = vectorstore.similarity_search_with_score(query, k=k)
    results = []
    for doc, distance in docs:
        page = int(doc.metadata["page"]) if doc.metadata.get("page") is not None else 0
        score = 1.0 / (1.0 + float(distance))
        results.append({"text": doc.page_content, "page": page, "score": score})
    return results


def research_agent(state: AgentState):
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
        vectorstore = get_vectorstore(state["paper_id"])
        all_docs = vectorstore.get()
        if all_docs and all_docs.get("documents"):
            global_context = "\n\n[START OF PAPER — TITLE / ABSTRACT AREA]:\n" + "\n\n".join(
                all_docs["documents"][:5]
            )
    except Exception:
        pass

    docs_with_scores = retrieve(state["paper_id"], search_query, k=RETRIEVAL_K, mode=RETRIEVAL_MODE)
    sources = set()
    for item in docs_with_scores:
        if item["page"] > 0:
            sources.add(item["page"])

    specific_context = "\n\n[TARGETED SEARCH RESULTS RELEVANT TO THE QUESTION]:\n" + "\n\n".join(
        f"[Source: Unknown, Page: {item['page']}]\n{item['text']}"
        for item in docs_with_scores
    )

    return {
        "search_query": search_query,
        "context": f"{meta_context}{global_context}\n\n{specific_context}",
        "sources": sorted(sources),
    }


def _architecture_counts_are_supported(question: str, context: str) -> bool:
    if not re.search(r"\b(?:how many|number of|count of)\b", question, re.IGNORECASE):
        return True

    requested_counts = []
    if re.search(r"\blayers?\b", question, re.IGNORECASE):
        requested_counts.append("layers?")
    if re.search(r"\bheads?\b", question, re.IGNORECASE):
        requested_counts.append("heads?")
    if not requested_counts:
        return True

    number = r"(?:\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)"
    for term in requested_counts:
        count_pattern = (
            rf"\b{number}\s+(?:(?:transformer|encoder|decoder|attention)\s+)?{term}\b"
            rf"|\b{term}\s*(?:is|are|=|:)\s*{number}\b"
        )
        if not re.search(count_pattern, context, re.IGNORECASE):
            return False
    return True


def _normalize_unanswerable_response(answer: str) -> str:
    refusal = "I cannot find the answer in the provided documents."
    missing_answer_lead = re.compile(
        r"^(?:the\b.{0,120}\b(?:is|are)\s+not\s+(?:explicitly\s+)?"
        r"(?:stated|provided|described|mentioned)|"
        r"the paper\b.{0,80}\b(?:does not|did not)\s+"
        r"(?:state|provide|describe|mention))\b",
        re.IGNORECASE,
    )
    if refusal.casefold() in answer.casefold() or missing_answer_lead.search(answer.strip()):
        return refusal
    return answer


def writer_agent(state: AgentState):
    if not _architecture_counts_are_supported(state["question"], state["context"]):
        return {"answer": "I cannot find the answer in the provided documents."}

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
- Before answering, verify that the context explicitly states each requested fact and connects it to the system or metric in the question. Retrieved background or a related number is not sufficient evidence.
- For requested numeric details, including architecture settings and performance metrics, use a value only when the context explicitly gives that value for the requested item. Never infer common defaults.
- A method's name appearing in the paper does not establish how it works; if the paper does not describe it, say the description is not provided.
- Keep results tied to the exact system and task reported. Do not present attack success as the performance of a proposed defense, or reuse a related number as the answer to a different metric.
- Some questions may ask for details the paper does not provide. When the evidence is absent or only indirectly related, prioritize abstaining over filling the gap.
- Cite paper-specific factual claims with markers in exactly this form: [p. 3]. Only cite page numbers present in the targeted search results.
- State facts directly and naturally, as if you had simply read the paper. Never mention where in the context you found something (don't say "targeted search results", "metadata", or guess a page number unless one was explicitly given in a [Source: ..., Page: ...] tag).
- Do not guess or fabricate specifics. If the context truly lacks the information, respond with exactly: "I cannot find the answer in the provided documents." and nothing else.
{history_text}

User Question: {state['question']}
Research Paper Context:
{state['context']}

Final Academic Answer:"""

    response = llm.invoke(prompt)
    return {"answer": _normalize_unanswerable_response(response.content.strip())}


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
