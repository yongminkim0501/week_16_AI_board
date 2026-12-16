# “이 질문을 새 글로 올려도 될까?”가 처리되는 과정

두 스레드가 전역 카운터를 10만 번씩 증가시켰는데 `join` 후에도 결과가 20만보다 작다. 질문을 쓰고 **AI로 점검**을 누르면 어떤 일이 일어날까?

| 구성 요소 | 이 예에서 하는 일 |
| --- | --- |
| LLM | 초안과 지금까지 본 결과를 읽고 다음 행동 한 가지를 고른다. |
| Agent | Go가 모델의 선택을 받아 도구를 실행하고 결과를 다시 모델에 전달한다. 이 반복을 통해 요청을 처리한다. |
| RAG | 게시판에서 비슷한 내용을 찾는다. 질문 답변 모드에서는 찾은 근거로 답도 만든다. |
| MCP | Agent가 `get_post` 같은 도구를 이름과 인자로 호출하고 결과를 받는 규약이다. |

## 1. AI Agent 설계

![요청부터 모델의 선택, 실행 검사, 검색과 기록까지](diagrams/ai-agent.svg)

검색에서 “스레드”라는 단어가 겹쳐도 한 글은 메모리 구조를, 다른 글은 동기화 문제를 물을 수 있다. 그래서 초안과 비슷한 문단을 찾은 뒤 실제 원문과 댓글을 확인한다. 참고 글의 주제가 추천 제목에 섞이는 문제도 있었다. 그래서 첫 행동을 고를 때 초안에서 먼저 제목을 제안하고, 유효한 제목이면 마지막까지 유지한다.

| 방식 | 다음 행동을 정하는 쪽 | 장점과 비용 |
| --- | --- | --- |
| 고정 순서 | Go가 미리 정한 함수 순서 | 실행을 예측하기 쉽다. 결과에 따라 순서를 바꾸려면 분기 코드를 더 작성해야 한다. |
| 혼합형 | 모델이 유형을 고르고 Go가 유형별 절차를 실행 | 호출 횟수를 예측하기 쉽다. 절차 중간에 새 단서를 발견해도 미리 작성한 분기까지만 대응한다. |
| **자율형 · 현재 구현** | 모델이 지금까지의 결과를 보고 매번 행동을 선택 | ID를 모르면 글을 찾고, 이미 알면 바로 요약할 수 있다. 판단마다 비용과 지연이 생기고 매번 선택이 달라질 수 있다. |

자연어 요청과 검색 결과가 달라질 때마다 모델이 다음 행동을 고르는 과정을 살펴보기 위해 자율형을 택했다. Go는 **실행할 수 있는 행동과 종료 조건**을 관리한다. 잘못된 순서로 끝내거나 같은 도구를 계속 실행하는 일을 막기 위해서다.

### 다음 행동은 어떻게 정할까?

[글쓰기 화면](../frontend/src/components/board/post-compose.tsx)은 초안을 `question`에 넣고 `intent: "duplicate"`를 보낸다. [도우미 화면](../frontend/src/components/board/assistant-screen.tsx)에서 유형 없이 요청하면 모델이 첫 행동을 고르면서 유형도 분류한다.

[workflow.go](../backend/internal/agent/workflow.go)의 `loop`에서 한 바퀴마다 다음 작업을 한다.

1. [decision.go](../backend/internal/agent/decision.go)의 `actions()`가 지금 고를 수 있는 행동을 만든다.
2. 이번 요청, 허용 목록, 아직 읽지 않은 ID, 이전 결과, 남은 횟수를 [Structured](../backend/internal/llm/openai.go)에 전달한다. [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)로 `action`의 허용값을 제한한다.
3. Go가 모델의 선택을 확인한다. `finish`이면 답에 필요한 항목을 검사한다. 도구이면 [execute](../backend/internal/agent/tools.go)가 실행하고 `observation`에 결과나 실패 이유를 넣는다.
4. 다음 차례에는 그 결과까지 포함해서 다시 묻는다.

`decision`은 모델이 요청한 행동이고 `observation`은 서버가 실제로 실행해 본 결과다. 예를 들어 원문을 읽으려는 단계에서 두 값의 핵심 필드만 꺼내면 다음과 같다.

```json
{"action":"get_post","post_id":"process-thread-memory"}
```

```json
{"action":"get_post","output":{"id":"process-thread-memory","title":"스레드끼리 공유하는 메모리와 따로 가지는 영역이 궁금합니다"}}
```

실제로는 본문 앞 2,500자와 댓글 최대 5개의 앞 400자씩도 모델에 준다. 모델은 이 결과를 받기 전까지 원문을 읽었는지 알 수 없다.

## 2. MCP 설계

![같은 Go 프로세스의 MCP 클라이언트와 서버, 게시판 도구 네 개](diagrams/mcp.svg)

[MCP](https://modelcontextprotocol.io/docs/learn/architecture)는 애플리케이션과 도구 제공자가 같은 형식으로 소통하게 한다. 이 게시판에서 호스트는 Go API다. 안에 MCP 클라이언트와 서버가 하나씩 있다. [공식 Go SDK](https://github.com/modelcontextprotocol/go-sdk)의 `mcp.NewInMemoryTransports()`가 두 쪽을 메모리에서 연결한다. 별도 프로세스나 포트를 준비할 필요가 없다.

```text
Agent가 고른 get_post
  → Go의 tools.GetPost(ctx, id)
  → MCP Client가 tools/call {name, arguments} 전송
  → MCP Server가 인자 검사 후 등록된 getPost 호출
  → PostgreSQL에서 글과 댓글 조회
  → StructuredContent를 Go의 post.Post로 변환
  → 다음 판단의 observation
```

- [서버](../backend/internal/boardmcp/server.go)는 `mcp.AddTool`로 네 함수를 등록한다. 입력 구조체가 인자 형식을 정한다.
- [클라이언트](../backend/internal/boardmcp/client.go)는 `session.CallTool`로 도구 이름과 인자를 보낸다. 등록 도구는 MCP의 `tools/list`로 조회할 수 있다. Agent는 코드에서 허용한 도구만 선택지로 제공한다.
- `rag_search`와 `rag_ask`는 같은 Go 프로그램의 [RAG 서비스](../backend/internal/rag/service.go)를 직접 호출한다. 화면의 사용 도구 목록에는 RAG 동작과 MCP 호출이 함께 나온다.

| MCP 도구 | 입력 | 결과 |
| --- | --- | --- |
| `search_posts` | `query`, `tag`, `days` | 키워드·태그·최근 일수로 최신 글 최대 10건 검색. 0일은 전체 기간 |
| `get_post` | `post_id` | 실제 본문과 댓글 |
| `summarize_thread` | `post_id` | 글 ID와 제목, 본문과 댓글의 쟁점 요약 |
| `suggest_tags` | `title`, `body` | 초안에서 추린 태그 1~5개 |

같은 프로세스에서 시작하면 시연은 간단하다. 대신 Go 서버가 종료되면 도구 서버도 종료된다. 별도 실행 파일로 나누려면 표준 입출력(stdio), 여러 앱에서 공유하려면 Streamable HTTP를 고려할 수 있다. 독립 배포 시에는 인증과 권한 관리, 연결 실패 대응이 더 필요하다.

## 3. Agent Workflow

![결과를 받아 다시 결정하는 반복과 중복 점검의 실제 실행 순서](diagrams/agent-workflow.svg)

[실제 응답과 실행 로그](ai-results.json)에서 `글쓰기 화면에서 중복 점검`을 찾으면 아래 순서가 나온다. 한 번의 실행 예다.

| 차례 | 모델의 선택 | 그 뒤 Go가 확인한 내용 |
| --- | --- | --- |
| 1 | `rag_search` | 벡터 검색에서 `process-thread-memory`가 후보로 나왔다. 원문을 읽을 수 있게 됐다. |
| 2 | `get_post` | 실제 본문과 댓글을 받았다. 읽은 ID를 다음 선택지에서 뺐다. |
| 3 | `suggest_tags` | 초안의 태그를 얻었다. |
| 4 | `finish` | 완료 조건 중 일부를 충족하지 못해 `incomplete_finish`가 기록됐다. 부족한 항목을 알려 주고 다시 요청했다. |
| 5 | `finish` | 필수 항목이 채워져 중복 판단과 제안을 돌려줬다. |

개발 중 사례에서는 **모델 판단이 5번, 도구 호출이 3번**이다. 최종 검증에서는 모델 판단이 4번, 도구 호출이 3번이었다. `decide`는 모델에게 다음 행동을 묻는 단계다. `finish`는 결과를 제출하는 행동이다. 도구 내부에서 임베딩이나 태그 생성 API를 따로 호출하므로 도구 수와 OpenAI 요청 수도 다를 수 있다.

### 어느 시점에 끝나나?

| 유형 | Go가 확인하는 종료 조건 |
| --- | --- |
| `qa` | `rag_ask`를 시도했다. 검색 근거가 부족하면 해당 안내를 그대로 보여 준다. |
| `writing` | `suggest_tags`를 시도했고 제목과 조언이 있다. |
| `duplicate` | 유사 글 검색과 태그 추천을 시도했다. 후보가 있다면 최소 한 건의 조회도 시도했다. 중복 판단과 작성 제안을 검사한다. 성공적으로 조회한 후보만 출처가 된다. |
| `summary` | 지정된 글을 요약한다. ID를 모르면 검색한다. 글을 특정하기 어려우면 후보나 추가 질문을 돌려줄 수 있다. |

[run.go](../backend/internal/agent/run.go)는 도구 실행을 최대 5회로 제한하고 같은 도구에 같은 인자를 반복해서 보내지 않는다. 판단에도 상한이 있어 잘못된 인자나 불완전한 완료 요청이 반복돼도 멈춘다. 조회 실패는 사용자에게 알리고 중복 판단을 보류한다. **글을 게시하는 권한은 사용자에게 있다.** AI가 제목과 태그를 제안해도 적용과 저장은 별도 버튼으로 한다.

## 직접 확인하기

[실행 준비](../README.md)를 마친 뒤 `/assistant`에서 “RAG에서 chunk size는 어떻게 정하나요 글의 댓글을 요약해 줘”라고 물어본다. 다음으로 같은 게시글을 직접 열고 **AI 요약 보기**를 누른다. 첫 요청은 대상을 찾아야 하고 두 번째 요청에는 이미 글 ID가 있다. 사용한 도구를 비교해 보면 검색이 필요한 시점을 이해하기 쉽다.

```sql
SELECT id, intent, duration_ms, steps, failures
FROM agent_runs
ORDER BY created_at DESC
LIMIT 5;
```

응답의 `run_id`로 실행 기록을 찾을 수 있다. DB에는 단계 이름, 성공 여부, 소요 시간, 오류 안내를 기록한다. Agent 실행 로그에는 초안과 모델의 내부 추론을 보관하지 않는다.
