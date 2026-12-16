# AI Board · 정글 학습 게시판 도우미

질문을 쓰다가 **“이거 이미 올라온 글인가?”** 싶을 때 초안을 점검하는 게시판이다. 관련 글을 찾아 중복 가능성과 이유를 보여 주고, 새 글을 쓸지 기존 글에 댓글을 남길지 제안한다. 게시판을 근거로 질문에 답하거나 긴 글과 댓글을 요약할 수도 있다.

[Agent와 MCP를 코드로 따라가기](docs/agent-workflow.md) · [실제 질문과 응답](docs/ai-results.json) · [백엔드](backend/README.md) · [프론트엔드](frontend/README.md)

```text
브라우저 → Next.js → Go REST API ┬─ 게시판 ────────── PostgreSQL
             3001        8081    ├─ RAG ───────────── pgvector + OpenAI
                                 └─ Agent ─┬─ 다음 행동 선택 · OpenAI
                                           ├─ RAG 검색 및 답변
                                           └─ MCP Client ↔ MCP Server
```

- **웹** · Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui
- **서버** · Go, net/http, pgx, Goldmark, 공식 MCP Go SDK
- **저장소와 AI** · PostgreSQL 17, pgvector, OpenAI Responses API와 Embeddings API

## 실행 방법

Go 1.25 이상, Node.js 24, npm, Make가 필요하다. PostgreSQL 17에 [pgvector](https://github.com/pgvector/pgvector#installation)를 설치하고 서버를 실행한다. 아래 명령은 저장소 루트 기준이다.

```sh
npm --prefix frontend ci
createdb -h 127.0.0.1 week16_ai_board
cp -n backend/.env.example backend/.env.local
```

사용 중인 DB가 있으면 `createdb`를 건너뛴다. `backend/.env.local`의 `OPENAI_API_KEY`에 본인 키를 입력한 다음 실행한다.

```sh
make setup
make embed
make dev
```

[게시판 열기](http://127.0.0.1:3001) · [API 상태 확인](http://127.0.0.1:8081/health)

| 설정 | 용도 |
| --- | --- |
| `OPENAI_API_KEY` | 서버에서만 사용한다. 키 없이 게시판만 쓸 때는 `make embed`를 생략한다. |
| `OPENAI_MODEL` | 답변과 Agent 판단 모델. 기본값은 `gpt-5.4-mini`다. |
| `DATABASE_URL` | 셸에서 설정한다. 기본값은 `postgresql://127.0.0.1:5432/week16_ai_board?sslmode=disable`이다. |
| `WEB_PORT`, `API_PORT` | 기본값은 3001, 8081이다. 변경 예시는 `make dev WEB_PORT=3002 API_PORT=8082`다. |

`make api`는 백엔드만, `make web`은 프론트엔드만 실행한다. `make setup`을 반복해도 같은 ID의 글과 댓글은 다시 넣지 않는다. 임베딩과 AI 요청에는 OpenAI 사용료가 발생할 수 있다. 게시글·댓글, 질문이나 초안이 처리 과정에서 OpenAI에 전달되므로 민감한 정보는 입력하지 않는다.

## 화면과 통합 시연

| 화면 | 할 수 있는 일 |
| --- | --- |
| [목록](http://127.0.0.1:3001/) | 제목·작성자·태그·작성일 확인, 검색, 태그 필터 |
| [게시글 상세](http://127.0.0.1:3001/posts/rag-chunk-size) | 마크다운 본문, 목차, 댓글 작성, **AI 요약 보기** |
| [글쓰기](http://127.0.0.1:3001/posts/new) | 초안·태그 입력, 미리보기, **AI로 점검**, 제안 적용과 저장 |
| [AI 도우미](http://127.0.0.1:3001/assistant) | 에이전트 또는 게시글 검색 모드로 질문, 답변과 참고 글 열기 |

글쓰기 화면에서 제목을 비워 두고 아래 내용을 입력한 뒤 **AI로 점검**을 누른다.

> 프로세스와 스레드 차이를 공부했는데 문맥 교환 비용이 아직 헷갈립니다.
> 이 질문을 게시판에 올려도 될까요?

[실제 점검 결과](docs/ai-results.json)의 `integration` 항목에서 다음 응답을 확인할 수 있다.

| 항목 | 실행 결과 |
| --- | --- |
| 사용한 도구 | `rag_search` → `get_post` → `suggest_tags` |
| 참고 글 | [시스템 콜을 할 때마다 다른 스레드로 문맥 교환이 일어나나요?](http://127.0.0.1:3001/posts/context-switch-syscall) · `context-switch-syscall` |
| 중복 판단과 제안 | 기존 글은 시스템 콜 중 스레드 전환 여부를 다룬다. 질문은 전환 비용에 관한 것이어서 비교할 상황을 구체화해 새 글로 올리도록 권했다. |
| 추천 제목 | 프로세스와 스레드의 문맥 교환 비용 차이가 헷갈립니다 |
| 추천 태그 | 프로세스, 스레드, 문맥교환, 운영체제 |

**제목 적용**과 **태그 적용**을 따로 선택할 수 있다. 브라우저에서 두 제안을 적용한 뒤 **저장**을 눌러 상세 화면에 제목·본문·태그가 나타나는 것까지 확인했다. AI는 글을 자동으로 게시하지 않는다.

## API와 데이터 구조

| 메서드 | 경로 | 기능 |
| --- | --- | --- |
| GET | `/health` | Go 서버 상태 확인 |
| GET | `/api/posts` | 목록, 검색, 페이지 이동 |
| GET | `/api/posts/{id}` | 글과 댓글 조회 |
| POST | `/api/posts` | 글 작성 |
| POST | `/api/posts/{id}/comments` | 댓글 작성 |
| POST | `/api/rag/ask` | 질문에 게시글 근거와 출처를 붙여 답변 |
| POST | `/api/agent/run` | 요청 유형에 맞춰 도구를 사용하고 결과와 실행 ID 반환 |

[초기 데이터](frontend/src/data/posts.json)는 기술 블로그와 학습 Q&A 형식의 글 50개, 댓글 46개다. [DB 스키마](backend/migrations)에서 게시글 ID로 데이터를 찾는다. 외래 키는 두지 않았다.

| 테이블 | 저장하는 값 |
| --- | --- |
| `posts` | 글 ID, 제목, 마크다운 본문, 작성자, 태그 배열, 작성 시각 |
| `comments` | 댓글 ID, 글 ID, 작성자, 내용, 작성 시각 |
| `post_chunks` | 글 ID, 순번, 종류, 원문 조각, `vector(1536)`. 글 ID와 순번 조합은 유일하다. |
| `agent_runs` | 실행 ID, 요청 유형, 단계별 성공 여부·시간, 실패 사유, 전체 처리 시간, 실행 시각 |

## RAG로 근거 찾기

1. [문서 변환](backend/internal/rag/document.go)에서 본문을 마크다운 `##` 소제목 단위로 나눈다. 긴 구간은 UTF-8 문자 경계를 지켜 6,000바이트 이하로 나눈다. 제목과 태그를 묶고 댓글도 따로 담는다.
2. `text-embedding-3-small`로 변경된 조각만 벡터로 변환한다. 초기 DB에서 본문 278개, 제목·태그 50개, 댓글 46개로 총 **374개**의 1,536차원 벡터를 확인했다. 새 글과 댓글은 저장 후 백그라운드에서 색인한다.
3. 질문도 같은 모델로 임베딩하고 [pgvector 검색](backend/internal/rag/repository.go)에서 코사인 거리 순으로 상위 3개 청크를 찾는다. 유사도 하한은 질문 답변 0.30, 중복 점검 0.36이다.
4. [답변 생성](backend/internal/rag/service.go)에서 검색 내용을 질문과 함께 모델에 전달한다. 인용한 ID를 검색 결과와 대조하고 글 제목을 붙인다. 근거가 없거나 출처를 확인할 수 없으면 근거 부족을 안내한다.

## MCP와 Agent

[MCP 서버](backend/internal/boardmcp/server.go)에 네 가지 도구를 등록했다. [클라이언트](backend/internal/boardmcp/client.go)와 서버는 동일한 Go 프로세스에서 메모리로 통신한다. 입력을 검사하고 호출 이름, 성공 여부, 소요 시간을 기록한다.

| 도구 | 기능 |
| --- | --- |
| `search_posts` | 키워드·태그·최근 일수로 글 검색 |
| `get_post` | ID로 본문과 댓글 가져오기 |
| `summarize_thread` | 본문과 댓글 흐름 요약 |
| `suggest_tags` | 초안에 맞는 태그 최대 5개 추천 |

[Agent](backend/internal/agent/workflow.go)는 요청을 질문 답변, 중복 점검, 글쓰기 보조, 글·댓글 요약 중 하나로 분류한다. 화면에서 유형을 지정한 경우 그 값을 유지한다. 모델이 직전 결과를 보고 다음 행동이나 종료를 선택한다. Go는 허용된 도구만 실행하며 같은 인자의 재호출을 막고 최대 5회까지만 실행한다. 최종 답변에는 사용한 도구, 출처, 실패 시 이유를 표시한다.

![Agent의 실행 흐름과 중복 점검 예](docs/diagrams/agent-workflow.svg)

[AI Agent 설계](docs/diagrams/ai-agent.svg) · [MCP 설계](docs/diagrams/mcp.svg) · [왜 이 방식을 선택했는지와 실제 Go 코드](docs/agent-workflow.md)

## 테스트 질문 5개와 실행 결과

서버 실행 중 다른 터미널에서 `make check-ai`를 실행한다. Next.js 프록시를 거쳐 확인하려면 `make check-ai API_PORT=3001`을 사용한다. [검증 스크립트](scripts/check-ai.mjs)는 아래 다섯 질문과 문맥 교환 통합 시나리오, 빈 질문과 잘못된 요청 유형에 대한 400 응답을 검사한다. 초기 데이터 기준 **8건 통과**. 모델의 문장과 도구 순서는 실행마다 달라질 수 있다.

| 질문 | 확인한 결과 |
| --- | --- |
| TCP 흐름 제어와 혼잡 제어는 각각 무엇을 보호하나요? | 수신자의 처리 용량과 네트워크 혼잡을 구분하고 `tcp-flow-congestion`을 인용했다. |
| 화성의 두 위성 이름과 각각의 공전 주기를 알려줘. | 게시판에 근거가 부족하다고 답하고 출처를 비웠다. |
| 두 스레드가 전역 카운터를 각각 10만 번 증가시켰는데 join 후에도 20만보다 작아요. 왜 그런가요? | `process-thread-memory` 원문을 확인해 중복 가능성이 높다고 판단하고 기존 글의 댓글로 이어서 질문하도록 제안했다. |
| git bisect로 검색 오류를 처음 만든 커밋을 찾은 경험을 글로 쓰려고 해. 제목과 태그를 추천해 줘. | 글쓰기 요청으로 분류하고 “git bisect로 검색 오류를 처음 만든 커밋 찾기”와 태그 5개를 추천했다. |
| 이 글의 핵심 내용과 댓글에서 나온 제안을 함께 요약해 줘. (`rag-chunk-size`) | 긴 코드와 설명이 분리되는 문제, 청크 크기와 겹침 범위를 실험하자는 댓글을 요약했다. |

[검증 당시 요청, 실제 응답과 실행 단계](docs/ai-results.json)에서 실행 ID는 생략했다. 로컬에서는 응답의 `run_id`로 `agent_runs`를 조회할 수 있다.

```sh
go -C backend build ./...
go -C backend vet ./...
go -C backend mod verify
npm --prefix frontend run validate:data
npm --prefix frontend run lint
npm --prefix frontend run typecheck
API_ORIGIN=http://127.0.0.1:8081 npm --prefix frontend run build
```

## 구현하며 배운 점과 한계

- 문맥 교환을 물었는데 교착 상태와 다익스트라 글도 후보에 섞였다. 중복 점검에는 조금 더 높은 유사도 기준을 적용했다. 지금 값은 예제 데이터에서 정한 초기값이다. 질문별 정답 목록을 늘려 관련 글을 놓치는 경우도 측정할 필요가 있다.
- 모델이 같은 원문을 다시 읽거나 결과를 갖추기 전에 종료를 요청했다. 읽은 ID를 선택지에서 제거하고 종료 조건을 코드로 검사했다. 자율형은 매 판단에 시간이 들어 단순 질문은 RAG 모드로도 요청할 수 있게 했다.
- 상위 청크 여러 개가 같은 글에서 나올 수 있다. 글별로 후보를 묶어 비교하면 더 다양한 출처를 보여 줄 수 있다. 색인 대기열은 메모리에 있어 중단 시 `make embed`로 복구한다. 운영 환경에서는 작업 이력을 DB에 보관하고 재시도하는 방식으로 개선할 수 있다.
