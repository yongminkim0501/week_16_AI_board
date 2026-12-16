#!/usr/bin/env node
import assert from "node:assert/strict";
import posts from "../frontend/src/data/posts.json" with { type: "json" };

const origin = process.env.API_ORIGIN || "http://127.0.0.1:8081";
const rag = "/api/rag/ask";
const agent = "/api/agent/run";
const titles = new Map(posts.map(({ id, title }) => [id, title]));

const questions = [
  {
    name: "게시판 근거로 답변",
    path: rag,
    input: { question: "TCP 흐름 제어와 혼잡 제어는 각각 무엇을 보호하나요?" },
    source: "tcp-flow-congestion",
  },
  {
    name: "관련 글이 없는 질문",
    path: rag,
    input: { question: "화성의 두 위성 이름과 각각의 공전 주기를 알려줘." },
    noEvidence: true,
  },
  {
    name: "글쓰기 화면에서 중복 점검",
    path: agent,
    input: {
      intent: "duplicate",
      title: "스레드끼리 공유하는 메모리와 따로 가지는 영역이 궁금합니다",
      question: "두 스레드가 전역 카운터를 각각 10만 번 증가시켰는데 join 후에도 20만보다 작아요. 왜 그런가요?",
    },
    source: "process-thread-memory",
    tools: ["rag_search", "get_post", "suggest_tags"],
  },
  {
    name: "자연어로 글쓰기 보조 요청",
    path: agent,
    input: { question: "git bisect로 검색 오류를 처음 만든 커밋을 찾은 경험을 글로 쓰려고 해. 제목과 태그를 추천해 줘." },
    tools: ["suggest_tags"],
  },
  {
    name: "원문과 댓글 요약",
    path: agent,
    input: {
      intent: "summary",
      post_id: "rag-chunk-size",
      question: "이 글의 핵심 내용과 댓글에서 나온 제안을 함께 요약해 줘.",
    },
    source: "rag-chunk-size",
    tools: ["summarize_thread"],
  },
];

function check(test, result) {
  assert.match(result.answer, /\S/);
  assert.ok(Array.isArray(result.sources));
  for (const { id, title } of result.sources) {
    assert.match(id, /\S/);
    assert.match(title, /\S/);
    if (titles.has(id)) assert.equal(title, titles.get(id));
  }
  if (test.source) {
    assert.ok(result.sources.some(({ id }) => id === test.source), test.source + " 출처 누락");
  }
  if (test.excluded) {
    for (const { id } of result.sources) assert.ok(!test.excluded.includes(id), id + " 관련 없는 출처");
  }
  if (test.noEvidence) {
    assert.deepEqual(result.sources, []);
    assert.match(result.answer, /근거.*(부족|없|충분하지|찾지 못)/);
  }
  if (test.path !== agent) return;

  assert.equal(result.intent, test.input.intent ?? "writing");
  assert.match(result.run_id, /\S/);
  assert.ok(Array.isArray(result.tools));
  assert.ok(result.tools.length >= 1 && result.tools.length <= 5);
  assert.equal(result.failures?.length ?? 0, 0);
  for (const tool of result.tools) {
    if (tool !== "get_post") assert.equal(result.tools.filter((name) => name === tool).length, 1);
  }
  for (const tool of test.tools) assert.ok(result.tools.includes(tool), tool + " 호출 누락");
  if (result.intent === "duplicate") {
    assert.equal(result.answer, `초안을 관련 글 ${result.sources.length}건과 비교했어요.`);
    if (test.titlePattern) assert.match(result.title, test.titlePattern);
    assert.match(result.duplicate, /\S/);
    assert.match(result.suggestion, /\S/);
  }
  if (test.tools.includes("suggest_tags")) {
    assert.match(result.title, /\S/);
    assert.ok(Array.isArray(result.tags) && result.tags.length > 0 && result.tags.length <= 5);
    for (const tag of result.tags) assert.match(tag, /\S/);
  }
}

async function run(test) {
  const { name, path, input } = test;
  const report = { name, path, input };
  try {
    const res = await fetch(new URL(path, origin), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(120_000),
    });
    report.status = res.status;
    report.result = await res.json();
    assert.equal(res.status, test.status ?? 200);
    if (res.ok) check(test, report.result);
    else assert.match(report.result.error, /\S/);
    report.passed = true;
  } catch (error) {
    report.passed = false;
    report.error = error.message;
    process.exitCode = 1;
  }
  return report;
}

const validation = [
  await run({ name: "빈 질문", path: rag, input: { question: " " }, status: 400 }),
  await run({ name: "잘못된 요청 유형", path: agent, input: { question: "확인", intent: "invalid" }, status: 400 }),
];
const results = [];
for (const test of questions) results.push(await run(test));
const integration = await run({
  name: "문맥 교환 질문 초안 점검",
  path: agent,
  input: {
    intent: "duplicate",
    question: "프로세스와 스레드 차이를 공부했는데 문맥 교환 비용이 아직 헷갈립니다.\n이 질문을 게시판에 올려도 될까요?",
  },
  source: "context-switch-syscall",
  excluded: ["deadlock-lock-order", "dijkstra-stale-entry"],
  titlePattern: /비용|오버헤드|성능/,
  tools: ["rag_search", "get_post", "suggest_tags"],
});
console.log(JSON.stringify({ validation, results, integration }, null, 2));
