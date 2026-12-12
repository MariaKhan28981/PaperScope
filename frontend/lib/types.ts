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

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: PaperSource[];
}

export interface PaperSource {
  page: number;
  source: string;
}
