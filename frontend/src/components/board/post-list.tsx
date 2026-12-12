"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedBackground } from "@/components/ui/animated-background";
import { SearchInput } from "@/components/ui/search-input";
import { useBoard } from "./board-provider";
import { Tag } from "./board-shell";
import { topicTags } from "@/lib/example-posts";
import { displayDate, normalizeTimestamp } from "@/lib/post-display";
import { cn } from "@/lib/utils";

export function PostList() {
  const { posts } = useBoard();
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("전체");
  const filtered = posts.filter(
    (post) =>
      (tag === "전체" || post.tags.includes(tag)) &&
      `${post.title} ${post.body} ${post.author} ${post.tags.join(" ")}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="board-page" aria-label="게시판">
      <div className="page-heading">
        <h1>
          게시판 <span className="post-count">{posts.length}</span>
        </h1>
      </div>
      <div className="list-toolbar">
        <SearchInput value={query} onChange={setQuery} />
        <div className="filter-row" aria-label="태그 필터">
          <AnimatedBackground value={tag} className="filter-active-surface">
            {["전체", ...topicTags].map((item) => (
              <button
                type="button"
                data-id={item}
                key={item}
                aria-pressed={tag === item}
                className={cn("filter", tag === item && "active")}
                onClick={() => setTag(item)}
              >
                {item}
              </button>
            ))}
          </AnimatedBackground>
        </div>
      </div>
      <div className="post-list">
        {filtered.map((post) => (
          <article className="post-row" key={post.id}>
            <Link href={`/posts/${post.id}`} className="post-title">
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
      {filtered.length === 0 && (
        <div className="empty-state">
          <Search size={25} />
          <h2>검색 결과가 없어요</h2>
          <p>다른 검색어나 태그로 찾아보세요.</p>
          <Button
            variant="outline"
            onClick={() => {
              setQuery("");
              setTag("전체");
            }}
          >
            전체 글 보기
          </Button>
        </div>
      )}
    </section>
  );
}
