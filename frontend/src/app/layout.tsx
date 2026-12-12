import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { BoardProvider } from "@/components/board/board-provider";
import { BoardShell } from "@/components/board/board-shell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "AI Board",
  description: "생각을 나누고 지식을 연결하는 게시판 미리보기",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">
        <BoardProvider>
          <BoardShell>{children}</BoardShell>
        </BoardProvider>
      </body>
    </html>
  );
}
