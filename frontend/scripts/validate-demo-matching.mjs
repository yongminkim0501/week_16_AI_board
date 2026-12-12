import assert from "node:assert/strict";
import { matchesDemoTag } from "../src/lib/demo-matching.ts";

const ragQuestion = "RAG에서 chunk size는 어떻게 정하나요?";
assert.equal(matchesDemoTag(ragQuestion, "RAG"), true);
assert.equal(matchesDemoTag(ragQuestion, "C"), false);
assert.equal(matchesDemoTag("C 메모리", "C"), true);
assert.equal(
  matchesDemoTag("운영체제에서 메모리를 어떻게 관리하나요?", "운영체제"),
  true,
);
assert.equal(matchesDemoTag("embedding과 RAG를 공부합니다", "embedding"), true);
assert.equal(matchesDemoTag("학습에서 debugging을 봅니다", "DB"), false);
console.log("데모 태그 검사 통과: 영문 단어 경계, 명시적 C, 한국어 조사.");
