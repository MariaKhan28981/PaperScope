export interface Paper {
  id: string;
  filename: string;
  title: string;
  author: string;
  num_chunks: number;
  num_pages: number;
  uploaded_at: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
