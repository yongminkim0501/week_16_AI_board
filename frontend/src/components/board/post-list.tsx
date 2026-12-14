"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, MessageSquare } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/ui/animated-background";
import { SearchInput } from "@/components/ui/search-input";
import { Tag } from "./board-shell";
import { errorMessage, listPosts } from "@/lib/board-api";
import { displayDate, normalizeTimestamp } from "@/lib/post-display";
import { cn } from "@/lib/utils";

const topicTags = [
  "전체",
  "정글",
  "알고리즘",
  "운영체제",
  "네트워크",
  "회고",
  "RAG",
];
const pageSize = 20;
const initialFilters = { query: "", tag: "전체", page: 1 };
type ListResult = Awaited<ReturnType<typeof listPosts>> | { error: string };

export function PostList() {
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState<ListResult>();
  const { query, tag, page } = filters;
  const data = result && "posts" in result ? result : null;
  const pageCount = data ? Math.ceil(data.total / pageSize) : 0;

  useEffect(() => {
    const controller = new AbortController();
    const { query, tag, page } = filters;
    const params = new URLSearchParams({
      limit: String(pageSize),
      offset: String((page - 1) * pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (tag !== "전체") params.set("tag", tag);

    const timer = window.setTimeout(
      async () => {
        try {
          const posts = await listPosts(params, controller.signal);
          if (!controller.signal.aborted) setResult(posts);
        } catch (error) {
          if (!controller.signal.aborted)
            setResult({ error: errorMessage(error) });
        }
      },
      query ? 200 : 0,
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters]);

  function load(next: Partial<typeof filters>) {
    setResult(undefined);
    setFilters({ ...filters, page: 1, ...next });
  }

  function goToPage(page: number) {
    load({ page });
    window.scrollTo({ top: 0 });
  }

  return (
    <section className="board-page" aria-label="게시판">
      <div className="page-heading">
        <h1>
          게시판 {data && <span className="post-count">{data.total}</span>}
        </h1>
      </div>
      <div className="list-toolbar">
        <SearchInput value={query} onChange={(query) => load({ query })} />
        <div className="filter-row" aria-label="태그 필터">
          <AnimatedBackground value={tag} className="filter-active-surface">
            {topicTags.map((item) => (
              <button
                type="button"
                data-id={item}
                key={item}
                aria-pressed={tag === item}
                className={cn("filter", tag === item && "active")}
                onClick={() => load({ tag: item })}
              >
                {item}
              </button>
            ))}
          </AnimatedBackground>
        </div>
      </div>
      {!result && (
        <p role="status" className="empty-state field-help">
          게시글을 불러오고 있어요.
        </p>
      )}
      {result && "error" in result && (
        <div className="empty-state">
          <p role="alert">{result.error}</p>
          <Button variant="outline" onClick={() => load({ page })}>
            다시 시도
          </Button>
        </div>
      )}
      <div className="post-list" aria-busy={!result}>
        {data?.posts.map((post) => (
          <article className="post-row" key={post.id}>
            <Link
              href={`/posts/${encodeURIComponent(post.id)}`}
              className="post-title"
            >
              {post.title}
            </Link>
            <div className="tags">
              {post.tags.map((item) => (
                <Tag key={item}>{item}</Tag>
              ))}
            </div>
            <div className="post-meta">
              <span>{post.author}</span>
              <span className="meta-dot">·</span>
              <time dateTime={normalizeTimestamp(post.created_at)}>
                {displayDate(post.created_at)}
              </time>
              <span
                className="comment-count"
                aria-label={`댓글 ${post.comments.length}개`}
              >
                <MessageSquare size={14} />
                {post.comments.length}
              </span>
            </div>
          </article>
        ))}
      </div>
      {pageCount > 1 && (
        <nav aria-label="게시글 페이지" className="post-pagination">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => goToPage(page - 1)}
          >
            이전
          </Button>
          <span>
            {page} / {pageCount}
          </span>
          <Button
            variant="outline"
            disabled={page >= pageCount}
            onClick={() => goToPage(page + 1)}
          >
            다음
          </Button>
        </nav>
      )}
      {data?.posts.length === 0 &&
        (query.trim() || tag !== "전체" || page > 1 ? (
          <div className="empty-state">
            <Search size={25} />
            <h2>검색 결과가 없어요</h2>
            <p>다른 검색어나 태그로 찾아보세요.</p>
            <Button variant="outline" onClick={() => load(initialFilters)}>
              전체 글 보기
            </Button>
          </div>
        ) : (
          <div className="empty-state">
            <h2>아직 게시글이 없어요</h2>
            <Link href="/posts/new" className={buttonVariants()}>
              첫 글 쓰기
            </Link>
          </div>
        ))}
    </section>
  );
}
