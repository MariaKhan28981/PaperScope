import type { Metadata } from "next";
import { fetchPaper } from "@/lib/api";

interface ChatLayoutProps {
  children: React.ReactNode;
  params: {
    paperId: string;
  };
}

export async function generateMetadata({
  params,
}: ChatLayoutProps): Promise<Metadata> {
  try {
    const paper = await fetchPaper(params.paperId);
    return { title: `${paper.title} | PaperScope` };
  } catch (cause) {
    console.error(`Unable to load paper metadata for ${params.paperId}.`, cause);
    return { title: "PaperScope" };
  }
}

export default function ChatLayout({ children }: ChatLayoutProps) {
  return children;
}
