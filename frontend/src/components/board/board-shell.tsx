"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Layers2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function BoardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const assistant = pathname === "/assistant";
  return (
    <>
      <a className="skip-link" href="#main-content">
        본문으로 건너뛰기
      </a>
      <header className="app-header">
        <div className="header-inner">
          <nav className="main-nav" aria-label="주 메뉴">
            <Link href="/" aria-current={!assistant ? "page" : undefined}>
              게시판
            </Link>
            <Link
              href="/assistant"
              aria-current={assistant ? "page" : undefined}
            >
              AI 도우미
            </Link>
          </nav>
          <Link
            href="/posts/new"
            className={cn(buttonVariants(), "header-write")}
          >
            글쓰기
          </Link>
        </div>
      </header>
      <main id="main-content" className="page-container">
        {children}
      </main>
    </>
  );
}
export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}
export function BackLink() {
  return (
    <Link href="/" className="back-link">
      <ArrowLeft size={17} />
      게시판
    </Link>
  );
}
