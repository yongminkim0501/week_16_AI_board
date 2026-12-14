"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { createPost, errorMessage } from "@/lib/board-api";

export function PostCompose() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [author, setAuthor] = useState("");
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !title.trim() || !body.trim()) return;
    setSaving(true);
    setError("");
    try {
      const post = await createPost({
        title: title.trim(),
        body: body.trim(),
        author: author.trim(),
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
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
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="post-body">내용</label>
          <textarea
            id="post-body"
            className="field compose-body"
            required
            maxLength={20000}
            readOnly={saving}
            placeholder="내용을 입력하세요"
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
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
            onChange={(event) => setTags(event.target.value)}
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
