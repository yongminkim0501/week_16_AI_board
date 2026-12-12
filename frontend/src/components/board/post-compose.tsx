"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { useBoard } from "./board-provider";

export function PostCompose() {
  const { addPost } = useBoard();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [author, setAuthor] = useState("");
  const [tags, setTags] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const id = `preview-${crypto.randomUUID()}`;
    addPost({
      id,
      title: title.trim(),
      body: body.trim(),
      author: author.trim() || "익명",
      tags: [
        ...new Set(
          tags
            .split(",")
            .map((tag) => tag.trim().replace(/^#/, ""))
            .filter(Boolean),
        ),
      ].slice(0, 5),
      created_at: new Date().toISOString(),
      comments: [],
    });
    router.push(`/posts/${id}`);
  }
  return (
    <div className="compose-page">
      <div className="page-heading">
        <h1>글쓰기</h1>
      </div>
      <form className="compose-form" onSubmit={submit}>
        <div className="form-field">
          <label htmlFor="post-title">제목</label>
          <input
            id="post-title"
            className="field title-field"
            required
            maxLength={100}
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
            placeholder="이름 (기본: 익명)"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
          />
        </div>
        <div className="compose-footer">
          <p className="field-help">새로고침하면 작성 내용이 사라져요.</p>
          <div className="compose-actions">
            <Link href="/" className={buttonVariants({ variant: "secondary" })}>
              취소
            </Link>
            <Button type="submit" disabled={!title.trim() || !body.trim()}>
              저장
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
