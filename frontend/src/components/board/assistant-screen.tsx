"use client";

import { useState, type FormEvent } from "react";
import { ArrowUp, Check, Copy, Plus, Sparkles, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TextShimmer } from "@/components/ui/text-shimmer";
import {
  PromptInput,
  PromptInputActions,
  PromptInputTextarea,
} from "@/components/ai/prompt-input";
import { PromptSuggestion } from "@/components/ai/prompt-suggestion";
import { TypingLoader } from "@/components/ai/typing-loader";
import type { AIMode } from "@/lib/ai-api";
import { useAIRequest } from "./use-ai-request";
import { AIResult } from "./ai-result";
import "./assistant.css";

const suggestions = {
  agent: [
    "프로세스와 스레드의 메모리 차이를 설명한 글을 찾아줘.",
    "BFS 방문 시점을 묻는 글이 이미 있을까?",
    "락 순서와 교착 상태에 관한 글의 제목과 태그를 추천해줘.",
  ],
  rag: [
    "RAG에서 청크 크기와 겹치는 범위는 어떻게 정하나요?",
    "TCP 흐름 제어와 혼잡 제어는 무엇이 다른가요?",
    "페이지 폴트는 프로그램 오류일 때만 발생하나요?",
  ],
};

const intentLabels = {
  qa: "게시판 답변",
  summary: "요약",
  duplicate: "중복 점검",
  writing: "글쓰기 제안",
  unknown: "처리 결과",
};

export function AssistantScreen() {
  const [mode, setMode] = useState<AIMode>("agent");
  const [input, setInput] = useState("");
  const [question, setQuestion] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );
  const { pending, result, error, clear, run } = useAIRequest();

  function ask(value = input) {
    const nextQuestion = value.trim();
    if (!nextQuestion || pending) return;
    setQuestion(nextQuestion);
    setInput("");
    setCopyState("idle");
    run({ question: nextQuestion }, mode);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask();
  }

  function reset() {
    clear();
    setQuestion("");
    setInput(pending ? question : "");
    setCopyState("idle");
  }

  async function copyAnswer() {
    if (!result) return;
    const text = [
      question,
      result.answer,
      result.duplicate,
      result.suggestion,
      result.title,
      result.tags?.join(", "),
      ...(result.sources ?? []).map(
        (post) =>
          `${post.title}\n${window.location.origin}/posts/${encodeURIComponent(post.id)}`,
      ),
    ]
      .filter(Boolean)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <section className="ai-screen" aria-label="AI 질문과 답변">
      <header className="ai-page-header">
        <h1>AI 도우미</h1>
        {question && (
          <Button variant="ghost" className="ai-reset-button" onClick={reset}>
            {!pending && <Plus size={16} aria-hidden />}
            {pending ? "요청 취소" : "새 질문"}
          </Button>
        )}
      </header>

      <div className="ai-mode" role="group" aria-label="답변 방식">
        {(["agent", "rag"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            disabled={pending}
            onClick={() => {
              if (mode === option) return;
              setMode(option);
              setInput(input || question);
              setQuestion("");
              clear();
            }}
          >
            {option === "agent" ? (
              <>
                <Sparkles size={15} aria-hidden />
                에이전트
              </>
            ) : (
              <>
                <Search size={15} aria-hidden />
                게시글 검색 · RAG
              </>
            )}
          </button>
        ))}
      </div>
      <p className="ai-mode-help" id="ai-mode-help">
        {mode === "agent"
          ? "요청에 맞춰 게시글을 찾고 중복 여부를 확인하거나 제목과 태그를 추천해요."
          : "질문과 가까운 게시글을 찾아 원문을 근거로 답해요."}
      </p>

      {question && (
        <div className="ai-thread" aria-busy={pending}>
          <div className="ai-question-message">
            <p>{question}</p>
          </div>
          {pending && (
            <div className="ai-thinking" role="status">
              <TypingLoader />
              <TextShimmer duration={1.4}>
                {mode === "agent"
                  ? "요청을 처리하고 있어요"
                  : "관련 게시글을 찾고 있어요"}
              </TextShimmer>
            </div>
          )}
          {error && (
            <div className="ai-retry">
              <p role="alert" className="form-error">
                {error}
              </p>
              <Button variant="outline" onClick={() => ask(question)}>
                다시 시도
              </Button>
            </div>
          )}
          {result && (
            <div aria-live="polite">
              <h2 className="ai-answer-title">
                {intentLabels[result.intent ?? "qa"] ?? "처리 결과"}
              </h2>
              <AIResult result={result} />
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
                  ? "복사하지 못했어요. 본문을 선택해 복사해 주세요."
                  : copyState === "copied"
                    ? "답변을 복사했어요."
                    : ""}
              </p>
            </div>
          )}
        </div>
      )}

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
            placeholder={
              mode === "agent"
                ? "어떤 도움이 필요한가요?"
                : "게시글에서 궁금한 점을 물어보세요"
            }
            aria-describedby="ai-mode-help"
            required
          />
          <PromptInputActions>
            <span className="field-help">Shift + Enter로 줄바꿈</span>
            <Button
              type="submit"
              className="ai-send-button"
              disabled={!input.trim() || pending}
            >
              보내기 <ArrowUp size={16} aria-hidden />
            </Button>
          </PromptInputActions>
        </PromptInput>
      </form>

      {!question && (
        <section className="ai-suggestions" aria-label="추천 질문">
          <h2>추천 질문</h2>
          {suggestions[mode].map((suggestion) => (
            <PromptSuggestion key={suggestion} onClick={() => ask(suggestion)}>
              {suggestion}
            </PromptSuggestion>
          ))}
        </section>
      )}
    </section>
  );
}
