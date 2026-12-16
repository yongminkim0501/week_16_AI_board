"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUp, Clock3, MessageSquare, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  BoardError,
  createComment,
  errorMessage,
  getPost,
} from "@/lib/board-api";
import type { Post } from "@/types/post";
import { BackLink, Tag } from "./board-shell";
import { displayDate, normalizeTimestamp } from "@/lib/post-display";
import { postSections } from "@/lib/post-markdown";
import { MarkdownBody } from "./markdown-body";
import { PostContents } from "./post-contents";
import { useAIRequest } from "./use-ai-request";
import { AIResult } from "./ai-result";
import "./post-detail.css";

function Avatar({ author }: { author: string }) {
  const initials =
    /^student(\d+)$/i.exec(author)?.[1] ?? Array.from(author)[0]?.toUpperCase();
  return (
    <span className="author-avatar" aria-hidden>
      {initials}
    </span>
  );
}

function PostSummary({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const { result, pending, error, run, clear } = useAIRequest();

  function summarize() {
    run({
      intent: "summary",
      question: "이 게시글의 핵심 내용과 댓글 흐름을 요약해줘.",
      post_id: id,
    });
  }

  function toggle() {
    if (pending) clear();
    if (!open && !result) summarize();
    setOpen(!open);
  }

  return (
    <>
      <Button
        className="summary-button"
        variant="secondary"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="post-summary"
      >
        <Sparkles size={15} aria-hidden />
        {pending ? "요약 취소" : open ? "요약 접기" : "AI 요약 보기"}
      </Button>
      <section
        id="post-summary"
        className="summary-content"
        aria-label="게시글과 댓글 요약"
        aria-live="polite"
        hidden={!open}
      >
        {pending && <p role="status">게시글과 댓글을 읽고 있어요.</p>}
        {result && <AIResult result={result} />}
        {error && (
          <>
            <p role="alert" className="form-error">
              {error}
            </p>
            <Button variant="outline" onClick={summarize}>
              다시 시도
            </Button>
          </>
        )}
      </section>
    </>
  );
}

function Article({ post }: { post: Post }) {
  const sections = useMemo(() => postSections(post.body), [post.body]);
  const minutes = Math.max(1, Math.ceil(post.body.length / 600));

  return (
    <article className="reading-panel">
      <header className="article-header">
        {post.tags.length > 0 && (
          <div className="tags">
            {post.tags.map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        )}
        <h1 className="detail-title">{post.title}</h1>
        <div className="detail-meta">
          <Avatar author={post.author} />
          <div className="byline">
            <strong>{post.author}</strong>
            <div className="reading-info">
              <time dateTime={normalizeTimestamp(post.created_at)}>
                {displayDate(post.created_at)}
              </time>
              <span>
                <Clock3 size={14} aria-hidden />약 {minutes}분
              </span>
              <a href="#comments">
                <MessageSquare size={14} aria-hidden />
                댓글 {post.comments.length}
              </a>
            </div>
          </div>
          <PostSummary id={post.id} key={post.comments.length} />
        </div>
      </header>
      <PostContents sections={sections} />
      <MarkdownBody body={post.body} />
    </article>
  );
}

export function PostDetail({ id }: { id: string }) {
  const [post, setPost] = useState<Post>();
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState<{
    missing: boolean;
    message: string;
  }>();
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
    <div className="reading-page" id="top">
      <Article post={post} />
      <section className="comments-section" id="comments">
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
                  <Avatar author={comment.author} />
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
            placeholder="비워두면 익명으로 표시돼요"
            maxLength={24}
            readOnly={saving}
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
          />
          <label htmlFor="comment-body">댓글</label>
          <textarea
            className="field"
            id="comment-body"
            placeholder="이 글에 대한 생각을 남겨보세요"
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
      <nav className="reading-nav reading-footer" aria-label="게시글 하단">
        <BackLink />
        <a href="#top" className="back-link">
          <ArrowUp size={16} aria-hidden />맨 위로
        </a>
      </nav>
    </div>
  );
}
