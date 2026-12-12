import { Paper, ChatMessage, PaperSource } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // response wasn't JSON, keep statusText
    }
    throw new Error(detail);
  }
  return res.json();
}

export async function fetchPapers(): Promise<Paper[]> {
  const res = await fetch(`${API_URL}/api/papers`, { cache: "no-store" });
  return handle<Paper[]>(res);
}

export async function fetchPaper(paperId: string): Promise<Paper> {
  const papers = await fetchPapers();
  const paper = papers.find((p) => p.id === paperId);
  if (!paper) throw new Error("Paper not found in the catalog.");
  return paper;
}

export async function uploadPaper(file: File): Promise<Paper> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}/api/papers/upload`, {
    method: "POST",
    body: form,
  });
  return handle<Paper>(res);
}

export async function deletePaper(paperId: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/papers/${paperId}`, { method: "DELETE" });
  await handle(res);
}

export async function askQuestion(
  paperId: string,
  question: string
): Promise<{ answer: string; sources: PaperSource[] }> {
  const res = await fetch(`${API_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paper_id: paperId, question }),
  });
  return handle<{ answer: string; sources: PaperSource[] }>(res);
}

export function paperFileUrl(paperId: string): string {
  return `${API_URL}/api/papers/${paperId}/file`;
}

export async function fetchMessages(paperId: string): Promise<ChatMessage[]> {
  const res = await fetch(`${API_URL}/api/papers/${paperId}/messages`, { cache: "no-store" });
  return handle<ChatMessage[]>(res);
}

export async function clearMessages(paperId: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/papers/${paperId}/messages`, { method: "DELETE" });
  await handle(res);
}

export async function checkHealth(): Promise<{ status: string; ollama_reachable: boolean }> {
  const res = await fetch(`${API_URL}/api/health`, { cache: "no-store" });
  return handle(res);
}
