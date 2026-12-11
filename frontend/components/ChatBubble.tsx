import { ChatMessage } from "@/lib/types";

export default function ChatBubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end animate-fade-in">
        <div className="max-w-[75%] rounded-2xl rounded-tr-sm border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm leading-relaxed text-amber-100">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start animate-fade-in">
      <div className="max-w-[80%] rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm leading-relaxed text-slate-200">
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  );
}
