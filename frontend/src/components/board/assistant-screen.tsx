"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUp, Check, ChevronRight, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextShimmer } from "@/components/ui/text-shimmer";
import {
  PromptInput,
  PromptInputActions,
  PromptInputTextarea,
} from "@/components/ai/prompt-input";
import { PromptSuggestion } from "@/components/ai/prompt-suggestion";
import { TypingLoader } from "@/components/ai/typing-loader";
import type { ExamplePost } from "@/lib/example-posts";
import { matchesDemoTag } from "@/lib/demo-matching";
import "./assistant.css";

const suggestions = [
  "알고리즘은 어떻게 복습하나요?",
  "운영체제는 무엇부터 공부하나요?",
  "RAG용 게시글은 어떻게 정리하나요?",
];

function getExample(question: string, examplePosts: ExamplePost[]) {
  const matchingPosts = examplePosts.filter((post) =>
    post.tags.some((tag) => matchesDemoTag(question, tag)),
  );
  return {
    posts: (matchingPosts.length ? matchingPosts : examplePosts).slice(0, 3),
    matched: matchingPosts.length > 0,
  };
}

export function AssistantScreen({
  examplePosts,
}: {
  examplePosts: ExamplePost[];
}) {
  const [input, setInput] = useState("");
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const responseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { posts: references, matched } = getExample(question, examplePosts);

  useEffect(() => {
    return () => {
      if (responseTimer.current) clearTimeout(responseTimer.current);
    };
  }, []);

  function ask(value = input) {
    const nextQuestion = value.trim();
    if (!nextQuestion || pending) return;
    setQuestion(nextQuestion);
    setInput("");
    setCopyState("idle");
    setPending(true);
    responseTimer.current = setTimeout(() => {
      setPending(false);
      responseTimer.current = null;
    }, 650);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask();
  }

  function reset() {
    if (responseTimer.current) clearTimeout(responseTimer.current);
    responseTimer.current = null;
    setQuestion("");
    setInput("");
    setPending(false);
    setCopyState("idle");
  }

  async function copyAnswer() {
    const text = [
      "AI Board · 예시 답변 (실제 AI가 생성한 답변이 아닙니다.)",
      `질문: ${question}`,
      ...references.map(
        (post, index) =>
          `${index + 1}. ${post.title}\n${post.excerpt}\n${window.location.origin}/posts/${post.id}`,
      ),
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <section className="ai-screen" aria-label="AI 질문과 예시 답변">
      <header className="ai-page-header">
        <h1>AI 도우미</h1>
        {question ? (
          <Button variant="ghost" className="ai-reset-button" onClick={reset}>
            새 질문
          </Button>
        ) : null}
      </header>

      {question ? (
        <div className="ai-thread" aria-busy={pending}>
          <div className="ai-question-message">
            <p>{question}</p>
          </div>
          {pending ? (
            <div className="ai-thinking" role="status">
              <TypingLoader />
              <TextShimmer duration={1.4}>
                예시 답변을 준비하고 있어요
              </TextShimmer>
            </div>
          ) : (
            <div className="ai-answer-content">
              <h2 className="ai-answer-title">답변</h2>
              {!matched ? (
                <p className="ai-answer-intro">
                  맞는 태그가 없어 최근 예시 글을 보여드려요.
                </p>
              ) : null}
              <ol className="ai-answer-excerpts">
                {references.map((post) => (
                  <li key={post.id}>
                    <h3>{post.title}</h3>
                    <p>{post.excerpt}</p>
                  </li>
                ))}
              </ol>
              <div className="ai-sources">
                <h2>참고 게시글</h2>
                {references.map((post) => (
                  <Link key={post.id} href={`/posts/${post.id}`}>
                    <span>{post.title}</span>
                    <ChevronRight size={16} />
                  </Link>
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={copyAnswer}
                className="ai-copy-button"
              >
                {copyState === "copied" ? (
                  <Check size={14} />
                ) : (
                  <Copy size={14} />
                )}
                {copyState === "copied" ? "복사됨" : "답변 복사"}
              </Button>
              <p
                className={copyState === "failed" ? "ai-copy-error" : "sr-only"}
                role="status"
              >
                {copyState === "failed"
                  ? "복사하지 못했어요. 본문을 선택해 복사해주세요."
                  : copyState === "copied"
                    ? "예시 답변을 복사했습니다."
                    : ""}
              </p>
            </div>
          )}
        </div>
      ) : null}

      <form className="ai-composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="ai-question">
          게시글에 대해 질문하기
        </label>
        <PromptInput
          value={input}
          onValueChange={setInput}
          onSubmit={ask}
          disabled={pending}
        >
          <PromptInputTextarea
            id="ai-question"
            maxLength={1000}
            placeholder="궁금한 내용을 물어보세요"
            aria-describedby="ai-example-notice"
            required
          />
          <PromptInputActions>
            <Button
              type="submit"
              className="ai-send-button"
              disabled={!input.trim() || pending}
            >
              보내기
              <ArrowUp size={16} />
            </Button>
          </PromptInputActions>
        </PromptInput>
        <p className="ai-composer-notice" id="ai-example-notice">
          AI 연결 전의 예시 답변이에요.
        </p>
      </form>

      {!question ? (
        <div className="ai-suggestions" aria-label="추천 질문">
          {suggestions.map((suggestion) => (
            <PromptSuggestion key={suggestion} onClick={() => ask(suggestion)}>
              {suggestion}
            </PromptSuggestion>
          ))}
        </div>
      ) : null}
    </section>
  );
}
