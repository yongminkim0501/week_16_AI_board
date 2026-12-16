"use client";

import { useState, type FormEvent } from "react";
import { MarkdownBody } from "./markdown-body";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useAIRequest } from "./use-ai-request";
import { AIResult } from "./ai-result";
import "./post-compose.css";
import { Button, buttonVariants } from "@/components/ui/button";
import { createPost, errorMessage } from "@/lib/board-api";

export function PostCompose() {
  const router = useRouter();
  const [preview, setPreview] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [author, setAuthor] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const review = useAIRequest();
  const tagList = tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  function inspect() {
    if (!body.trim() || saving || review.pending) return;
    review.run({
      intent: "duplicate",
      question: body.trim(),
      title: title.trim(),
      tags: tagList,
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !title.trim() || !body.trim()) return;
    if (review.pending) review.clear();
    setSaving(true);
    setError("");
    try {
      const post = await createPost({
        title: title.trim(),
        body: body.trim(),
        author: author.trim(),
        tags: tagList,
      });
      router.replace(`/posts/${encodeURIComponent(post.id)}`);
    } catch (error) {
      setError(errorMessage(error));
      setSaving(false);
    }
  }
  return (
    <div className="compose-page">
      <div className="page-heading">
        <h1>글쓰기</h1>
      </div>
      <form className="compose-form" onSubmit={submit} aria-busy={saving}>
        <div className="form-field">
          <label htmlFor="post-title">제목</label>
          <input
            id="post-title"
            className="field title-field"
            required
            maxLength={100}
            readOnly={saving}
            placeholder="제목을 입력하세요"
            value={title}
            onChange={(event) => {
              review.clear();
              setTitle(event.target.value);
            }}
          />
        </div>
        <div className="form-field">
          <div className="compose-editor-heading">
            <label htmlFor={preview ? undefined : "post-body"}>내용</label>
            <div
              className="compose-mode"
              role="group"
              aria-label="본문 표시 방식"
            >
              <button
                type="button"
                aria-pressed={!preview}
                onClick={() => setPreview(false)}
              >
                작성
              </button>
              <button
                type="button"
                aria-pressed={preview}
                onClick={() => setPreview(true)}
              >
                미리보기
              </button>
            </div>
          </div>
          {preview && (
            <section
              className="field compose-body compose-preview"
              aria-label="본문 미리보기"
            >
              {body.trim() ? (
                <MarkdownBody body={body} />
              ) : (
                <p className="field-help">
                  내용을 작성하면 여기에 미리보기가 표시돼요.
                </p>
              )}
            </section>
          )}
          <textarea
            hidden={preview}
            id="post-body"
            className="field compose-body"
            required={!preview}
            maxLength={20000}
            readOnly={saving}
            placeholder="마크다운으로 글을 작성해 보세요"
            aria-describedby="body-help"
            value={body}
            onChange={(event) => {
              review.clear();
              setBody(event.target.value);
            }}
          />
          <p className="field-help" id="body-help">
            마크다운 지원 · ## 소제목 · **강조** · - 목록 · `코드`
          </p>
        </div>
        <div className="form-field">
          <label htmlFor="post-tags">
            태그 <span className="optional">선택</span>
          </label>
          <input
            id="post-tags"
            className="field"
            maxLength={120}
            readOnly={saving}
            placeholder="정글, 알고리즘, 회고"
            value={tags}
            onChange={(event) => {
              review.clear();
              setTags(event.target.value);
            }}
            aria-describedby="tags-help"
          />
          <p id="tags-help" className="field-help">
            쉼표로 구분해 최대 5개
          </p>
        </div>
        <div className="form-field">
          <label htmlFor="post-author">
            작성자 <span className="optional">선택</span>
          </label>
          <input
            id="post-author"
            className="field"
            maxLength={24}
            readOnly={saving}
            placeholder="이름 (기본: 익명)"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
          />
        </div>
        <section
          className="draft-review"
          aria-label="AI 글 점검"
          aria-busy={review.pending}
        >
          <div className="draft-review-heading">
            <div>
              <h2>글을 올리기 전에</h2>
              <p className="field-help">
                {review.pending
                  ? "비슷한 글을 찾고 제목과 태그를 검토하고 있어요."
                  : "비슷한 글을 찾고 제목과 태그를 추천해요."}
              </p>
            </div>
            <Button
              variant="outline"
              type="button"
              onClick={review.pending ? review.clear : inspect}
              disabled={!body.trim() || saving}
            >
              <Sparkles size={16} aria-hidden />
              {review.pending ? "점검 취소" : "AI로 점검"}
            </Button>
          </div>
          {review.error && (
            <p className="form-error" role="alert">
              {review.error}
            </p>
          )}
          {review.result && (
            <div aria-live="polite">
              <AIResult
                result={review.result}
                draft={{ title, tags, setTitle, setTags, saving }}
              />
            </div>
          )}
        </section>
        <div className="compose-footer">
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="compose-actions">
            {!saving && (
              <Link
                href="/"
                className={buttonVariants({ variant: "secondary" })}
              >
                취소
              </Link>
            )}
            <Button
              type="submit"
              disabled={saving || !title.trim() || !body.trim()}
            >
              {saving ? "저장 중…" : "저장"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
