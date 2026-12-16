# Go 백엔드

Go 표준 라이브러리 `net/http`와 `pgx`로 만든 게시판 API다. [루트 실행 안내](../README.md)에 따라 DB를 준비한 뒤 `make api`로 실행한다.

## 요청 흐름

```text
cmd/api/main.go
    └─ internal/httpapi/router.go      경로 등록
           └─ internal/httpapi/posts.go      요청 해석과 응답
                  ├─ internal/post/validation.go  입력 정리와 검증
                  └─ internal/post/repository.go  PostgreSQL 조회와 저장
```

`internal/post/model.go`에 게시글과 댓글, 작성 요청의 데이터 구조를 정의했다. API의 `created_at`은 한국 시간(`+09:00`)으로 통일한다. `internal/database/postgres.go`는 DB 연결 풀을 만들고 연결을 확인한다.

## API

| 요청 | 동작 | 성공 응답 |
| --- | --- | --- |
| `GET /health` | 서버 상태 확인 | 200, `OK` |
| `GET /api/posts` | 최신순 목록과 검색 | 200, 게시글 배열 |
| `GET /api/posts/{id}` | 본문과 오래된 순서의 댓글 | 200, 게시글 |
| `POST /api/posts` | 글 작성 | 201, 생성한 게시글 |
| `POST /api/posts/{id}/comments` | 댓글 등록 | 201, 생성한 댓글 |

목록은 `limit`(기본 50, 최대 100), `offset`(기본 0), `q`(제목·본문·작성자·태그 부분 검색), `tag`(태그 일치)를 지원한다. 응답의 `X-Total-Count` 헤더에 검색 조건에 맞는 전체 글 수를 담는다.

```sh
curl 'http://127.0.0.1:8081/api/posts?q=chunk&tag=RAG&limit=20&offset=0'
curl -H 'Content-Type: application/json' -d '{"title":"첫 글","body":"안녕하세요","tags":["정글"]}' http://127.0.0.1:8081/api/posts
curl -H 'Content-Type: application/json' -d '{"body":"좋은 질문이에요."}' http://127.0.0.1:8081/api/posts/rag-chunk-size/comments
```

제목 100자, 본문 20,000자, 댓글 2,000자, 작성자 24자까지 받는다. 작성자를 생략하면 익명으로 저장한다. 태그는 앞의 `#`과 중복을 제거하고 최대 5개까지 받는다. 잘못된 입력은 400, 없는 글은 404, 너무 큰 요청은 413, JSON 이외의 요청 본문은 415로 응답한다.

## 데이터베이스와 실행 환경

- `cmd/setup`은 게시판과 청크 테이블을 순서대로 만들고 `../frontend/src/data/posts.json`을 같은 트랜잭션에서 적용한다. 기존 게시글은 수정하지 않는다.
- `000002_create_post_chunks.up.sql`은 DB에서 `vector` 확장을 활성화한다. 처음 활성화할 때는 확장을 생성할 권한이 필요하다.
- `comments.post_id`에는 게시글 ID를 저장한다. 외래 키와 자동 삭제는 없다. 댓글을 등록할 때 게시글이 존재하는지 같은 SQL 문에서 확인한다.
- `DATABASE_URL`을 생략하면 서버 상태만 확인할 수 있고 게시판 요청은 503을 반환한다. 설정한 DB에 연결하지 못하면 서버를 시작하지 않는다.
- `go run ./cmd/api`를 직접 실행하면 기본 포트는 8080이다. `make api`는 `API_HOST=127.0.0.1`과 `PORT=8081`을 지정한다.

## 게시글 임베딩

`make setup`을 마친 뒤 저장소 루트에서 `make embed`를 실행한다. `cmd/embed`는 PostgreSQL의 `posts`를 읽고, 저장된 청크의 순번과 내용이 모두 일치하는 글은 API 호출 없이 건너뛴다. 새 글을 추가하거나 본문을 수정했을 때 같은 명령을 다시 실행한다.

`post_chunks`는 청크마다 게시글 ID(`post_id`), 0부터 시작하는 순번(`chunk_index`), 본문(`content`), 벡터(`embedding vector(1536)`)를 저장한다. 외래 키는 없으며 같은 글의 같은 순번은 한 번만 저장할 수 있다. `make setup`은 청크를 생성하거나 임베딩 API를 호출하지 않는다.

`embedding.NewClientFromEnv()`는 `OPENAI_API_KEY`를 환경 변수에서 먼저 찾고, 없으면 백엔드 실행 경로의 `.env.local`을 읽는다. 로컬에서는 Git에서 제외된 `backend/.env.local`에 키를 설정한다.

`doc := rag.FromPost(p)`로 본문을 마크다운 소제목(`##`) 단위로 나눈다. `doc.Embed(ctx, client)`를 호출하면 본문 청크만 OpenAI의 `text-embedding-3-small`에 한 번에 보내고, 각 `doc.Chunks[i].Embedding`에 1,536차원 벡터를 담는다. 게시글 조회나 작성 시 자동으로 호출하지 않는다.

`rag.Repository.Save`는 글 하나를 한 트랜잭션으로 저장한다. 임베딩 도중 원문이 바뀌면 저장을 중단한다. 같은 순번의 청크는 갱신하고 본문이 짧아져 사라진 청크는 삭제한다. 중간에 실패해도 앞서 저장한 글은 유지되므로 `make embed`로 이어서 처리할 수 있다.

## Go 모듈

`go.mod`는 Go 버전과 의존성을 관리한다. 모듈 이름은 `github.com/yongminkim0501/week_16_AI_board/backend`다. 같은 디렉터리의 Go 소스 파일은 패키지로 묶는다. `internal` 아래 패키지는 `backend` 안의 코드에서 가져다 쓸 수 있다.

```sh
cd backend
go build ./...
go vet ./...
go mod verify
```

[Go 서버 프로젝트 구조](https://go.dev/doc/modules/layout#server-project) · [go mod init](https://go.dev/ref/mod#go-mod-init) · [go.sum](https://go.dev/ref/mod#go-sum-files)
