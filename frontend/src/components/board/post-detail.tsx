"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  BoardError,
  createComment,
  errorMessage,
  getPost,
} from "@/lib/board-api";
import type { Post } from "@/types/post";
import { BackLink, Tag } from "./board-shell";
import {
  bodyExcerpt,
  displayDate,
  normalizeTimestamp,
} from "@/lib/post-display";

export function PostDetail({ id }: { id: string }) {
  const [post, setPost] = useState<Post>();
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState<{
    missing: boolean;
    message: string;
  }>();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getPost(id, controller.signal)
      .then((item) => {
        if (!controller.signal.aborted) setPost(item);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError({
          missing: error instanceof BoardError && error.status === 404,
          message: errorMessage(error),
        });
      });
    return () => controller.abort();
  }, [id, attempt]);

  if (loadError)
    return (
      <div className="empty-state">
        <h1 role="alert">
          {loadError.missing ? "게시글을 찾을 수 없어요" : loadError.message}
        </h1>
        {!loadError.missing && (
          <Button
            onClick={() => {
              setLoadError(undefined);
              setAttempt(attempt + 1);
            }}
          >
            다시 시도
          </Button>
        )}
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          게시판으로
        </Link>
      </div>
    );
  if (!post)
    return (
      <p role="status" className="empty-state field-help">
        게시글을 불러오고 있어요.
      </p>
    );

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !body.trim()) return;
    setSaving(true);
    setNotice("");
    setSaveError("");
    try {
      const comment = await createComment(id, {
        author: author.trim(),
        body: body.trim(),
      });
      setPost(
        (current) =>
          current && {
            ...current,
            comments: [...current.comments, comment],
          },
      );
      setBody("");
      setNotice("댓글을 등록했어요.");
    } catch (error) {
      setSaveError(errorMessage(error));
    } finally {
      setSaving(false);
    }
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
          {summaryOpen ? "요약 접기" : "AI 요약 보기 (예시)"}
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
        <form
          onSubmit={submitComment}
          className="comment-form"
          aria-busy={saving}
        >
          <label htmlFor="comment-author">
            작성자 <span className="optional">선택</span>
          </label>
          <input
            className="field author-field"
            id="comment-author"
            placeholder="이름 (기본: 익명)"
            maxLength={24}
            readOnly={saving}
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
            readOnly={saving}
            rows={3}
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              setNotice("");
            }}
          />
          <div className="form-bottom">
            {saveError && (
              <p role="alert" className="form-error">
                {saveError}
              </p>
            )}
            {notice && (
              <p role="status" className="status-message">
                {notice}
              </p>
            )}
            <Button type="submit" disabled={saving || !body.trim()}>
              {saving ? "등록 중…" : "등록"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
