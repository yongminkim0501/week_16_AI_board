# AI Board

Day 1에서는 게시글 목록과 상세 조회, 글쓰기, 댓글 등록을 구현했다. 글과 댓글은 PostgreSQL에 저장된다. 요약 버튼과 AI 도우미는 아직 예시로 동작한다.

```text
브라우저 → Next.js → Go REST API → PostgreSQL
             3001        8081          5432
```

## 로컬 실행

Go 1.25 이상, Node.js 24, npm, PostgreSQL 17, pgvector, Make를 사용한다. PostgreSQL 17에 [pgvector](https://github.com/pgvector/pgvector#installation)를 설치하고 서버를 실행한 뒤 저장소 루트에서 아래 명령을 실행한다.

```sh
createdb -h 127.0.0.1 week16_ai_board
npm --prefix frontend ci
make setup
make dev
```

이미 만든 DB는 그대로 사용한다. `make setup`은 테이블을 준비하고 기술 블로그 형식의 예제 게시글 50개와 댓글 46개를 넣는다. 같은 ID의 글이 있으면 해당 글과 댓글을 건너뛴다.

게시글을 벡터로 저장하려면 `backend/.env.local`에 `OPENAI_API_KEY`를 설정하고 `make embed`를 실행한다. [임베딩 작업](backend/README.md#게시글-임베딩)은 새 글이나 본문 청크가 달라진 글만 OpenAI로 보내며 API 사용료가 발생할 수 있다.

이후에는 `make dev`로 [게시판](http://127.0.0.1:3001)과 [API](http://127.0.0.1:8081/health)를 함께 실행한다. 각각 실행하려면 `make web`과 `make api`를 사용한다. 종료는 Ctrl+C로 한다.

기본 DB 주소는 `postgresql://127.0.0.1:5432/week16_ai_board?sslmode=disable`이다. 다른 로컬 DB는 `DATABASE_URL` 환경 변수를 설정한 뒤 초기화와 실행에 같은 값을 사용한다. 포트 변경 예시는 `make dev WEB_PORT=3002 API_PORT=8082`다.

## 화면에서 확인하기

1. [게시판](http://127.0.0.1:3001)에서 `RAG` 태그와 `chunk size` 검색어를 함께 적용한다.
2. [예제 게시글](http://127.0.0.1:3001/posts/rag-chunk-size)에서 목차를 눌러 원하는 문단으로 이동하고 코드 복사, 댓글, 요약 예시를 확인한다.
3. [글쓰기](http://127.0.0.1:3001/posts/new)에서 제목과 마크다운 본문을 입력하고 미리보기를 확인한 뒤 저장한다. 작성자를 생략하면 익명으로 등록된다.
4. 새 글에 댓글을 작성하고 새로고침한다. 게시판으로 돌아가 새 글과 댓글 수를 확인한다.

세부 구조와 실행 방법은 [백엔드](backend/README.md)와 [프론트엔드](frontend/README.md)에 정리했다.
