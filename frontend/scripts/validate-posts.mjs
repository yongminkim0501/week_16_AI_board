import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const posts = JSON.parse(
  await readFile(new URL("../src/data/posts.json", import.meta.url), "utf8"),
);
const postKeys = [
  "id",
  "title",
  "body",
  "author",
  "tags",
  "comments",
  "created_at",
];
const commentKeys = ["author", "body", "created_at"];
const timestampPattern =
  /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?$/;

function nonempty(value, label) {
  assert.equal(typeof value, "string", `${label}: 문자열이어야 합니다`);
  assert.ok(value.trim(), `${label}: 비어 있을 수 없습니다`);
}

function exactKeys(value, required, optional, label) {
  assert.ok(
    value && typeof value === "object" && !Array.isArray(value),
    `${label}: 객체여야 합니다`,
  );
  for (const key of required)
    assert.ok(Object.hasOwn(value, key), `${label}.${key}: 필수 필드입니다`);
  for (const key of Object.keys(value))
    assert.ok(
      [...required, ...optional].includes(key),
      `${label}.${key}: 허용되지 않은 필드입니다`,
    );
}

function timestamp(value, label) {
  nonempty(value, label);
  const match = value.match(timestampPattern);
  assert.ok(match, `${label}: ISO 날짜와 시간이 필요합니다`);
  const calendarDate = new Date(`${match[1]}T00:00:00Z`);
  assert.ok(
    Number.isFinite(calendarDate.getTime()),
    `${label}: 유효하지 않은 날짜입니다`,
  );
  assert.equal(
    calendarDate.toISOString().slice(0, 10),
    match[1],
    `${label}: 유효하지 않은 날짜입니다`,
  );
  // A timezone-free seed value is KST, matching the display helper's convention.
  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    ? value
    : `${value}+09:00`;
  const result = Date.parse(normalized);
  assert.ok(Number.isFinite(result), `${label}: 유효하지 않은 시간입니다`);
  return result;
}

assert.ok(Array.isArray(posts), "게시글 데이터는 배열이어야 합니다");
assert.ok(posts.length >= 30, "예시 게시글은 최소 30개여야 합니다");
const ids = new Set();
let commentCount = 0;
for (const [index, post] of posts.entries()) {
  const label = `posts[${index}]`;
  exactKeys(post, postKeys, [], label);
  for (const key of ["id", "title", "body", "author"])
    nonempty(post[key], `${label}.${key}`);
  assert.ok(!ids.has(post.id), `${label}.id: 중복 ID ${post.id}`);
  ids.add(post.id);
  assert.ok(
    Array.isArray(post.tags) && post.tags.length > 0,
    `${label}.tags: 하나 이상의 태그가 필요합니다`,
  );
  post.tags.forEach((tag, tagIndex) =>
    nonempty(tag, `${label}.tags[${tagIndex}]`),
  );
  assert.equal(
    new Set(post.tags).size,
    post.tags.length,
    `${label}.tags: 중복 태그입니다`,
  );
  const createdAt = timestamp(post.created_at, `${label}.created_at`);
  assert.ok(
    Array.isArray(post.comments),
    `${label}.comments: 배열이어야 합니다`,
  );
  const commentIds = new Set();
  for (const [commentIndex, comment] of post.comments.entries()) {
    const commentLabel = `${label}.comments[${commentIndex}]`;
    exactKeys(comment, commentKeys, ["id"], commentLabel);
    for (const key of ["author", "body"])
      nonempty(comment[key], `${commentLabel}.${key}`);
    if (Object.hasOwn(comment, "id")) {
      nonempty(comment.id, `${commentLabel}.id`);
      assert.ok(
        !commentIds.has(comment.id),
        `${commentLabel}.id: 중복 댓글 ID입니다`,
      );
      commentIds.add(comment.id);
    }
    assert.ok(
      timestamp(comment.created_at, `${commentLabel}.created_at`) >= createdAt,
      `${commentLabel}: 댓글이 게시글보다 빠릅니다`,
    );
    commentCount += 1;
  }
}
console.log(
  `데이터 검증 통과: 게시글 ${posts.length}개, 댓글 ${commentCount}개. 필드·ID·태그·ISO 시간·댓글 순서 확인 완료.`,
);
