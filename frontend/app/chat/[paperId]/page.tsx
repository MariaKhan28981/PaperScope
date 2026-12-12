"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Trash2, MessageSquareText } from "lucide-react";
import Header from "@/components/Header";
import ChatBubble from "@/components/ChatBubble";
import AgentLoader from "@/components/AgentLoader";
import QuickActions from "@/components/QuickActions";
import ChatInput from "@/components/ChatInput";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { askQuestion, clearMessages, fetchMessages, fetchPaper } from "@/lib/api";
import { ChatMessage, Paper } from "@/lib/types";

export default function ChatPage() {
  // Same state and data flow as before -- only the JSX/markup changed.
  const { paperId } = useParams<{ paperId: string }>();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      const answer = await askQuestion(paperId, question);
      setMessages((m) => [...m, { role: "assistant", content: answer }]);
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

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-8">
        <Link
          href="/"
          className="mb-4 flex w-fit items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to library
        </Link>

        {paper && (
          <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <h1 className="text-xl font-semibold leading-snug text-slate-100">
                {paper.title}
              </h1>
              {paper.author && <p className="mt-1 text-xs text-slate-500">{paper.author}</p>}
            </div>
            {messages.length > 0 && (
              <button
                onClick={() => setConfirmOpen(true)}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400 transition-colors hover:bg-red-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            )}
          </div>
        )}

        <div className="flex-1 space-y-4 pb-40">
          {!historyLoaded && (
            <p className="text-xs text-slate-500">Pulling up your earlier conversation…</p>
          )}
          {historyLoaded && messages.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-slate-500">
              <MessageSquareText className="h-6 w-6" />
              <p className="text-sm">
                Ask anything about this paper — a summary, a specific method, what a table means.
              </p>
            </div>
          )}
          {messages.map((m, i) => (
            <ChatBubble key={i} message={m} />
          ))}
          {thinking && <AgentLoader />}
          <div ref={bottomRef} />
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="-mx-6 sticky bottom-0 mt-6 space-y-3 border-t border-slate-800/80 bg-slate-950 px-6 pb-6 pt-3">
          <QuickActions onSelect={(prompt) => handleSend(prompt)} disabled={thinking} />
          <ChatInput value={input} onChange={setInput} onSend={() => handleSend()} disabled={thinking} />
        </div>
      </div>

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
