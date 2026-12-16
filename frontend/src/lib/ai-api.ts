import { BoardError } from "./board-api";

export type AIMode = "agent" | "rag";

export type AIInput = {
  question: string;
  intent?: "duplicate" | "writing" | "summary" | "qa";
  post_id?: string;
  title?: string;
  tags?: string[];
};

export type AIResponse = {
  answer: string;
  sources: { id: string; title: string }[];
  intent?: AIInput["intent"] | "unknown";
  tools?: string[];
  run_id?: string;
  duplicate?: string;
  suggestion?: string;
  title?: string;
  tags?: string[];
  failures?: string[];
};

export async function requestAI(
  mode: AIMode,
  input: AIInput,
  signal: AbortSignal,
): Promise<AIResponse> {
  const endpoint = mode === "rag" ? "/api/rag/ask" : "/api/agent/run";
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || typeof body?.answer !== "string") {
    throw new BoardError(
      response.status,
      body?.error || "AI 응답을 받지 못했어요. 잠시 후 다시 시도해 주세요.",
    );
  }
  return body;
}
