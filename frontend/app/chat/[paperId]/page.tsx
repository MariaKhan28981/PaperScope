"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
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
  const [paperPanelSize, setPaperPanelSize] = useState(56);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);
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

  function resizePanels(clientX: number) {
    const bounds = panelsRef.current?.getBoundingClientRect();
    if (!bounds) return;

    const availableWidth = bounds.width - 12;
    const paperWidth = clientX - bounds.left - 6;
    const nextSize = Math.round((paperWidth / availableWidth) * 100);
    setPaperPanelSize(Math.max(30, Math.min(70, nextSize)));
  }

  function handleResizePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    resizePanels(event.clientX);
  }

  function handleResizePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      resizePanels(event.clientX);
    }
  }

  function handleResizeKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      setPaperPanelSize((size) => Math.max(30, Math.min(70, size + direction * 5)));
    } else if (event.key === "Home") {
      event.preventDefault();
      setPaperPanelSize(30);
    } else if (event.key === "End") {
      event.preventDefault();
      setPaperPanelSize(70);
    }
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
            className="min-w-0 flex-1 truncate rounded bg-accent-soft px-2 py-1 font-serif text-base font-semibold text-accent"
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

        <div
          ref={panelsRef}
          className="chat-resizable-grid grid min-h-0 flex-1 grid-cols-1"
          style={
            {
              "--paper-panel": `${paperPanelSize}fr`,
              "--chat-panel": `${100 - paperPanelSize}fr`,
            } as CSSProperties
          }
        >
          <section
            id="paper-panel"
            aria-label="Paper viewer"
            className={`${mobilePanel === "paper" ? "flex" : "hidden"} min-h-0 flex-col bg-sunken md:flex`}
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
              />
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-muted">
                Loading paper…
              </div>
            )}
          </section>

          <div
            role="separator"
            aria-label="Resize paper and chat panels"
            aria-controls="paper-panel chat-panel"
            aria-orientation="vertical"
            aria-valuemin={30}
            aria-valuemax={70}
            aria-valuenow={paperPanelSize}
            aria-valuetext={`Paper ${paperPanelSize}%, chat ${100 - paperPanelSize}%`}
            tabIndex={0}
            onPointerDown={handleResizePointerDown}
            onPointerMove={handleResizePointerMove}
            onKeyDown={handleResizeKeyDown}
            className="group hidden w-3 cursor-col-resize touch-none items-center justify-center bg-canvas md:flex"
          >
            <span className="h-10 w-1 rounded-full bg-line group-hover:bg-accent group-focus-visible:bg-accent" />
          </div>

          <section
            id="chat-panel"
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
                  <h2 className="font-serif text-lg text-ink">Ready to explore this paper?</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Ask a question or choose a suggested prompt below to get started.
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
