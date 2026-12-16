# Go 백엔드

[루트 실행 안내](../README.md)에 따라 DB와 `backend/.env.local`을 준비한 뒤 저장소 루트에서 `make api`를 실행한다. 별도의 Agent나 MCP 서버를 실행할 필요는 없다.

```text
cmd/api/main.go → internal/httpapi/router.go
                   ├─ posts.go → post.Repository → PostgreSQL
                   └─ ai.go    → rag.Service → 임베딩 · pgvector · 답변 생성
                               → agent.Service → RAG · MCP · 모델 판단
```

[cmd/api/ai.go](cmd/api/ai.go)가 같은 DB 연결 풀과 OpenAI 설정으로 검색 서비스, MCP 세션, Agent, 색인 작업을 초기화한다.

## 설정

| 설정 | 적용 위치와 기본값 |
| --- | --- |
| `DATABASE_URL` | 셸 또는 Make 인자. `make`의 기본 DB는 로컬 `week16_ai_board` |
| `OPENAI_API_KEY` | 셸 또는 `backend/.env.local`. 값이 없으면 게시판은 동작하고 AI 경로는 503 반환 |
| `OPENAI_MODEL` | 같은 위치. 기본 모델은 `gpt-5.4-mini`. 변경하려면 Responses API와 구조화 출력을 지원하는 모델 사용 |
| `API_HOST`, `PORT` | `make api`에서 `127.0.0.1`과 `8081` 지정. 포트는 `make api API_PORT=8082`로 변경 |

[환경 설정](internal/config/openai.go)은 OpenAI 항목에 대해 셸 값을 우선한다. `backend`에서 직접 `go run ./cmd/api`를 실행하면 기본 포트는 8080이다. 이때 `DATABASE_URL`을 생략하면 `/health`만 정상 응답한다. DB 주소를 지정했는데 연결에 실패하면 서버가 시작되지 않는다.

## 게시판 API

| 요청 | 성공 응답 |
| --- | --- |
| `GET /health` | 200, `OK` |
| `GET /api/posts` | 200, 최신순 글과 `X-Total-Count` 헤더 |
| `GET /api/posts/{id}` | 200, 본문과 시간순 댓글 |
| `POST /api/posts` | 201, 생성한 글 |
| `POST /api/posts/{id}/comments` | 201, 생성한 댓글 |

목록은 `limit`(기본 50, 최대 100), `offset`(기본 0), `q`(제목·본문·작성자·태그 부분 검색), `tag`(태그 일치)를 지원한다.

```sh
curl 'http://127.0.0.1:8081/api/posts?q=chunk&tag=RAG&limit=20&offset=0'
curl -H 'Content-Type: application/json' -d '{"title":"첫 글","body":"안녕하세요","tags":["정글"]}' http://127.0.0.1:8081/api/posts
curl -H 'Content-Type: application/json' -d '{"body":"좋은 질문이에요."}' http://127.0.0.1:8081/api/posts/rag-chunk-size/comments
```

제목 100자, 본문 20,000자, 댓글 2,000자, 작성자 24자까지 받는다. 작성자를 생략하면 익명으로 저장한다. 태그는 앞의 `#`과 중복을 제거하고 최대 5개까지 받는다. 잘못된 입력은 400, 없는 글은 404, 너무 큰 요청은 413, JSON 이외의 요청 본문은 415로 응답한다.

## AI API

```sh
curl -H 'Content-Type: application/json' -d '{"question":"TCP 흐름 제어는 무엇을 보호하나요?"}' http://127.0.0.1:8081/api/rag/ask
curl -H 'Content-Type: application/json' -d '{"question":"git bisect 회고 글 제목과 태그를 추천해 줘."}' http://127.0.0.1:8081/api/agent/run
curl -H 'Content-Type: application/json' -d '{"intent":"summary","post_id":"rag-chunk-size","question":"본문과 댓글을 요약해 줘."}' http://127.0.0.1:8081/api/agent/run
```

- `POST /api/rag/ask`는 `question`을 최대 6,000바이트까지 받는다. 결과는 `answer`와 `sources`다. 각 출처의 `id`와 `title`은 검색 결과에서 확인한다. 근거 부족은 200과 빈 출처 목록으로 표현한다.
- `POST /api/agent/run`은 `question`을 최대 20,000자까지 받는다. `intent`, `title`, `tags`, `post_id`는 선택 항목이다. 결과에 `intent`, `tools`, `run_id`, 필요 시 `title`, `tags`, `duplicate`, `suggestion`, `failures`가 포함된다. [Agent와 MCP 설계 및 실행 예](../docs/agent-workflow.md)를 참고한다.
- RAG는 75초, Agent는 100초 안에 처리하도록 제한한다. 도구 실행 실패는 최종 답변과 `failures`에 표시한다. HTTP 처리를 끝낼 수 없는 외부 서비스 오류는 502, 처리 시간 초과는 504로 응답할 수 있다.

## 게시글 임베딩

1. [cmd/setup](cmd/setup/main.go)이 게시판, pgvector와 청크, 청크 종류, Agent 기록 순으로 [마이그레이션](migrations)을 적용하고 예제 데이터를 넣는다. 이미 존재하는 게시글 ID는 건너뛴다. 외래 키를 걸지 않고 댓글 작성 시 게시글 존재 여부를 확인한다.
2. [cmd/embed](cmd/embed/main.go)가 50개씩 글을 읽고 [FromPost](internal/rag/document.go)가 본문, 제목과 태그, 댓글을 각각 청크로 변환한다. `##` 소제목은 Goldmark로 파싱한다. 첫 소제목까지의 도입부는 첫 섹션에 포함한다. 너무 긴 청크는 UTF-8 문자 경계를 보존해 최대 6,000바이트로 자른다.
3. [Index](internal/rag/embedding.go)는 기존 청크의 순번·종류·내용을 비교해 바뀐 부분만 한 번에 최대 32개씩 임베딩한다. [저장소](internal/rag/repository.go)가 글과 댓글의 변경 여부를 다시 확인하고 글 단위 트랜잭션에서 갱신과 남은 청크 삭제를 처리한다.
4. AI가 켜져 있으면 새 글이나 댓글 저장 후 채널에 글 ID를 넣는다. 작업자 한 개가 최신 글을 다시 읽어 색인한다. 대기열이 가득 차거나 서버가 중지돼 누락된 글은 `make embed`로 재처리한다.

```sql
SELECT kind, count(*), min(vector_dims(embedding)), max(vector_dims(embedding))
FROM post_chunks GROUP BY kind;

SELECT id, intent, steps, failures, duration_ms
FROM agent_runs ORDER BY created_at DESC LIMIT 5;
```

MCP 호출 내역은 서버 로그의 `MCP tools/call`에서 확인한다. 요청별 단계와 소요 시간은 `agent_runs`에 남는다. [재현 스크립트](../scripts/check-ai.mjs)는 API 실행 후 저장소 루트에서 `make check-ai`로 실행한다.
