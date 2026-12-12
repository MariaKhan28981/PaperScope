"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Header from "@/components/Header";
import ChatBubble from "@/components/ChatBubble";
import AgentLoader from "@/components/AgentLoader";
import QuickActions from "@/components/QuickActions";
import ChatInput from "@/components/ChatInput";
import PdfViewer from "@/components/PdfViewer";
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
  const [chatError, setChatError] = useState<string | null>(null);
  const [retryQuestion, setRetryQuestion] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [mobilePanel, setMobilePanel] = useState<"paper" | "chat">("chat");
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);

  useEffect(() => {
    fetchPaper(paperId).then(setPaper).catch((e) => setError(e.message));
    fetchMessages(paperId)
      .then(setMessages)
      .catch((e) => setError(e.message))
      .finally(() => setHistoryLoaded(true));
  }, [paperId]);

  useEffect(() => {
    try {
      window.localStorage.setItem("lastPaperId", paperId);
    } catch (cause) {
      console.warn("Could not save the last opened paper to local storage.", cause);
    }
  }, [paperId]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (shouldAutoScrollRef.current && container) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    }
  }, [messages, thinking]);

  async function handleSend(override?: string) {
    const question = (override ?? input).trim();
    if (!question || thinking) return;

    const userMessage: ChatMessage = { role: "user", content: question };
    setMessages((m) => [...m, userMessage]);
    setInput("");
    setThinking(true);
    setError(null);
    setChatError(null);
    setRetryQuestion(null);

    try {
      const response = await askQuestion(paperId, question);
      setMessages((m) => [
        ...m,
        { role: "assistant", content: response.answer, sources: response.sources },
      ]);
    } catch (e) {
      setMessages((current) => {
        const lastMessage = current[current.length - 1];
        return lastMessage?.role === "user" && lastMessage.content === question
          ? current.slice(0, -1)
          : current;
      });
      setRetryQuestion(question);
      setChatError(e instanceof Error ? e.message : "Something went wrong answering that.");
    } finally {
      setThinking(false);
    }
  }

  function handleMessagesScroll() {
    const container = messagesContainerRef.current;
    if (!container) return;
    shouldAutoScrollRef.current =
      container.scrollHeight - container.scrollTop - container.clientHeight < 120;
  }

  async function handleClearConfirmed() {
    setClearing(true);
    setError(null);
    setChatError(null);
    setRetryQuestion(null);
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
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-canvas">
      <Header />
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
          <Link href="/" className="shrink-0 text-sm text-accent">
            ← Library
          </Link>
          <span className="h-5 border-l border-line" aria-hidden="true" />
          <h1
            title={paper?.title ?? undefined}
            className="min-w-0 flex-1 truncate font-serif text-base text-ink"
          >
            {paper?.title ?? "Loading paper…"}
          </h1>
          {paper?.author && (
            <span className="hidden max-w-48 truncate text-xs text-muted sm:inline">
              {paper.author}
            </span>
          )}
          {paper && (
            <span className="shrink-0 rounded bg-sunken px-2 py-1 text-xs text-muted">
              {paper.num_pages} pages
            </span>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              disabled={thinking || clearing}
              onClick={() => setConfirmOpen(true)}
              className="shrink-0 px-2 py-1 text-xs text-danger disabled:opacity-50"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex h-10 shrink-0 border-b border-line md:hidden">
          {(["paper", "chat"] as const).map((panel) => (
            <button
              key={panel}
              type="button"
              onClick={() => setMobilePanel(panel)}
              aria-pressed={mobilePanel === panel}
              className={`flex-1 border-b-2 text-sm capitalize ${
                mobilePanel === panel ? "border-accent text-ink" : "border-transparent text-muted"
              }`}
            >
              {panel}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <section
            aria-label="Paper viewer"
            className={`${mobilePanel === "paper" ? "flex" : "hidden"} min-h-0 flex-col border-r border-line bg-sunken md:flex`}
          >
            {paper?.file_available === false ? (
              <div className="flex flex-1 items-center justify-center bg-sunken p-6">
                <p className="max-w-sm text-center text-sm leading-6 text-muted">
                  The original PDF is not stored for this older library entry. Upload the paper
                  again to use page-linked reading.
                </p>
              </div>
            ) : paper ? (
              <PdfViewer
                fileUrl={paperFileUrl(paper.id)}
                page={currentPage}
                onPageChange={setCurrentPage}
              />
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-muted">
                Loading paper…
              </div>
            )}
          </section>

          <section
            aria-label="Paper conversation"
            className={`${mobilePanel === "chat" ? "flex" : "hidden"} min-h-0 flex-col bg-surface md:flex`}
          >
            <div
              ref={messagesContainerRef}
              onScroll={handleMessagesScroll}
              className="min-h-0 flex-1 space-y-6 overflow-y-auto p-3"
              aria-live="polite"
            >
              {!historyLoaded && <p className="text-sm text-muted">Loading conversation…</p>}
              {historyLoaded && messages.length === 0 && (
                <div className="max-w-sm">
                  <h2 className="font-serif text-lg text-ink">{paper?.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Ask about its methods, findings, or limitations. Choose a prompt below to
                    get started.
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
                <p className="border border-line bg-sunken p-3 text-sm text-ink" role="alert">
                  {error}
                </p>
              )}
              {chatError && (
                <div
                  className="flex max-w-[85%] items-center justify-between gap-4 border border-danger bg-surface p-3 text-sm text-danger"
                  role="alert"
                >
                  <span>{chatError}</span>
                  {retryQuestion && (
                    <button
                      type="button"
                      onClick={() => handleSend(retryQuestion)}
                      disabled={thinking}
                      className="shrink-0 underline underline-offset-2 disabled:opacity-50"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-line bg-surface p-3">
              {historyLoaded && messages.length === 0 && (
                <div className="mb-3">
                  <QuickActions onSelect={(prompt) => handleSend(prompt)} disabled={thinking} />
                </div>
              )}
              <div>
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
