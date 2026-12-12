"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useBoard } from "./board-provider";
import { BackLink, Tag } from "./board-shell";
import {
  bodyExcerpt,
  displayDate,
  normalizeTimestamp,
} from "@/lib/post-display";

export function PostDetail({ id }: { id: string }) {
  const { posts, addComment } = useBoard();
  const post = posts.find((item) => item.id === id);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState("");
  if (!post)
    return (
      <div className="empty-state">
        <h1>게시글을 찾을 수 없어요</h1>
        <p>새로고침하면 작성한 글이 사라져요.</p>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          게시판으로
        </Link>
      </div>
    );
  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim()) return;
    addComment(id, {
      id: crypto.randomUUID(),
      author: author.trim() || "익명",
      body: body.trim(),
      created_at: new Date().toISOString(),
    });
    setBody("");
    setNotice("댓글을 등록했어요.");
  }
  return (
    <div className="reading-page">
      <BackLink />
      <article className="reading-panel">
        <div className="tags">
          {post.tags.map((tag) => (
            <Tag key={tag}>{tag}</Tag>
          ))}
        </div>
        <h1 className="detail-title">{post.title}</h1>
        <div className="detail-meta">
          <span>{post.author}</span>
          <span className="meta-dot">·</span>
          <time dateTime={normalizeTimestamp(post.created_at)}>
            {displayDate(post.created_at)}
          </time>
        </div>
        <Button
          className="summary-button"
          variant="secondary"
          onClick={() => setSummaryOpen(!summaryOpen)}
          aria-expanded={summaryOpen}
          aria-controls="post-summary"
        >
          <Sparkles size={15} />
          {summaryOpen ? "요약 접기" : "요약 보기"}
        </Button>
        {summaryOpen && (
          <section
            id="post-summary"
            className="summary-content"
            aria-label="예시 요약"
          >
            <p>{bodyExcerpt(post.body, 180)}</p>
            <small>본문 발췌 예시 · 실제 AI 요약이 아니에요.</small>
          </section>
        )}
        <div className="article-body">
          {post.body
            .split("\n")
            .filter(Boolean)
            .map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
        </div>
      </article>
      <section className="comments-section">
        <h2>
          댓글 <span>{post.comments.length}</span>
        </h2>
        {post.comments.length ? (
          <div className="comments-list">
            {post.comments.map((comment, index) => (
              <article
                className="comment"
                key={comment.id ?? `${post.id}-${comment.created_at}-${index}`}
              >
                <div className="comment-heading">
                  <strong>{comment.author}</strong>
                  <time dateTime={normalizeTimestamp(comment.created_at)}>
                    {displayDate(comment.created_at)}
                  </time>
                </div>
                <p>{comment.body}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="no-comments">아직 댓글이 없어요.</p>
        )}
        <form onSubmit={submitComment} className="comment-form">
          <label htmlFor="comment-author">
            작성자 <span className="optional">선택</span>
          </label>
          <input
            className="field author-field"
            id="comment-author"
            placeholder="이름 (기본: 익명)"
            maxLength={24}
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
          />
          <label htmlFor="comment-body">댓글</label>
          <textarea
            className="field"
            id="comment-body"
            placeholder="댓글을 입력하세요"
            required
            maxLength={2000}
            rows={3}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <div className="form-bottom">
            <p className="field-help">새로고침하면 작성 내용이 사라져요.</p>
            <Button type="submit" disabled={!body.trim()}>
              등록
            </Button>
          </div>
          {notice && (
            <p role="status" className="status-message">
              {notice}
            </p>
          )}
        </form>
      </section>
    </div>
  );
}
