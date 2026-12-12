export interface Paper {
  id: string;
  filename: string;
  title: string;
  author: string;
  num_chunks: number;
  num_pages: number;
  uploaded_at: string;
  file_available?: boolean;
}

export interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: number[];
  created_at?: string;
}

export type ChatMessage = Message;

export interface ChatResponse {
  answer: string;
  sources: number[];
}
