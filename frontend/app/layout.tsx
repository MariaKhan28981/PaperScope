import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaperScope — AI Research Paper Assistant",
  description: "Chat with your academic papers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
