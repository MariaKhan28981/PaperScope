"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Header from "@/components/Header";
import ChatBubble from "@/components/ChatBubble";
import AgentLoader from "@/components/AgentLoader";
import QuickActions from "@/components/QuickActions";
import ChatInput from "@/components/ChatInput";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import {
  askQuestion,
  clearMessages,
  fetchMessages,
  fetchPaper,
  paperFileUrl,
} from "@/lib/api";
import { ChatMessage, Paper } from "@/lib/types";

export default function ChatPage() {
  const { paperId } = useParams<{ paperId: string }>();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [mobilePanel, setMobilePanel] = useState<"paper" | "chat">("chat");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchPaper(paperId).then(setPaper).catch((e) => setError(e.message));
    fetchMessages(paperId)
      .then(setMessages)
      .catch((e) => setError(e.message))
      .finally(() => setHistoryLoaded(true));
  }, [paperId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking]);

  async function handleSend(override?: string) {
    const question = (override ?? input).trim();
    if (!question || thinking) return;

    const userMessage: ChatMessage = { role: "user", content: question };
    setMessages((m) => [...m, userMessage]);
    setInput("");
    setThinking(true);
    setError(null);

    try {
      const response = await askQuestion(paperId, question);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: response.answer, sources: response.sources },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong answering that.");
    } finally {
      setThinking(false);
    }
  }

  async function handleClearConfirmed() {
    setClearing(true);
    setError(null);
    try {
      await clearMessages(paperId);
      setMessages([]);
      setConfirmOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to clear the conversation.");
    } finally {
      setClearing(false);
    }
  }

  function handleSelectPage(page: number) {
    setCurrentPage(page);
    setMobilePanel("paper");
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-canvas">
      <Header />
      <main className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col px-4 md:px-8">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line py-4">
          <div className="min-w-0">
            <Link href="/" className="text-xs text-muted underline underline-offset-4">
              Library
            </Link>
            <h1 className="mt-2 line-clamp-2 font-serif text-xl leading-tight text-ink md:text-2xl">
              {paper?.title ?? "Loading paper…"}
            </h1>
            {paper?.author && <p className="mt-1 text-sm text-muted">{paper.author}</p>}
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="mt-5 shrink-0 border border-line px-3 py-2 text-xs text-ink"
            >
              Clear history
            </button>
          )}
        </div>

        <div className="flex shrink-0 border-b border-line md:hidden">
          {(["paper", "chat"] as const).map((panel) => (
            <button
              key={panel}
              type="button"
              onClick={() => setMobilePanel(panel)}
              aria-pressed={mobilePanel === panel}
              className={`flex-1 border-b-2 py-3 text-sm capitalize ${
                mobilePanel === panel ? "border-accent text-ink" : "border-transparent text-muted"
              }`}
            >
              {panel}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-2 md:gap-6 md:py-5">
          <section
            aria-label="Paper viewer"
            className={`${mobilePanel === "paper" ? "flex" : "hidden"} min-h-0 flex-col md:flex`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-line py-3">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Paper
              </h2>
              <span className="text-xs text-muted">
                {paper ? `${paper.num_pages} pages` : ""}
              </span>
            </div>
            {paper?.file_available === false ? (
              <div className="flex flex-1 items-center justify-center bg-surface-muted p-6">
                <p className="max-w-sm text-center text-sm leading-6 text-muted">
                  The original PDF is not stored for this older library entry. Upload the paper
                  again to use page-linked reading.
                </p>
              </div>
            ) : paper ? (
              <iframe
                key={`${paper.id}-${currentPage}`}
                title={`PDF viewer for ${paper.title}`}
                src={`${paperFileUrl(paper.id)}#page=${currentPage}`}
                className="min-h-0 flex-1 bg-surface-muted"
              />
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-muted">
                Loading paper…
              </div>
            )}
          </section>

          <section
            aria-label="Paper conversation"
            className={`${mobilePanel === "chat" ? "flex" : "hidden"} min-h-0 flex-col md:flex`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-line py-3">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Conversation
              </h2>
              <span className="text-xs text-muted">Answers linked to the paper</span>
            </div>

            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto py-5">
              {!historyLoaded && <p className="text-sm text-muted">Loading conversation…</p>}
              {historyLoaded && messages.length === 0 && (
                <div className="max-w-sm py-8">
                  <p className="font-serif text-lg text-ink">Ask the paper a question</p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    Ask about its methods, findings, or limitations. Page citations open the
                    corresponding page in the reader.
                  </p>
                </div>
              )}
              {messages.map((message, index) => (
                <ChatBubble
                  key={`${message.role}-${index}`}
                  message={message}
                  onSelectPage={handleSelectPage}
                />
              ))}
              {thinking && <AgentLoader />}
              {error && (
                <p className="border border-line bg-surface-muted p-3 text-sm text-ink" role="alert">
                  {error}
                </p>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="shrink-0 border-t border-line bg-canvas py-3">
              <QuickActions onSelect={(prompt) => handleSend(prompt)} disabled={thinking} />
              <div className="mt-3">
                <ChatInput
                  value={input}
                  onChange={setInput}
                  onSend={() => handleSend()}
                  disabled={thinking}
                />
              </div>
            </div>
          </section>
        </div>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        title="Clear Conversation History?"
        description="This action will permanently remove all chat history for this paper context. It cannot be undone."
        confirmLabel="Yes, Clear"
        busy={clearing}
        onConfirm={handleClearConfirmed}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
