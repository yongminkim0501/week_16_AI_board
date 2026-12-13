# 정글 AI 게시판 (Day 1)

RAG, MCP, Agent 학습용 최소 게시판입니다. Flask + SQLite + HTML/JS(fetch)만 사용합니다.

## 실행 (Windows PowerShell)

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python database.py   # 테이블 생성 (기존 데이터 유지)
python seed.py       # Seed 게시글 34개 + 댓글 (여러 번 실행해도 중복 없음)
python app.py        # http://127.0.0.1:5000
```

## 파일 구조

| 파일 | 역할 |
|---|---|
| `app.py` | HTTP 요청 처리, 입력값 검증 |
| `database.py` | SQLite 연결과 조회·저장 함수 (AI 기능에서 재사용) |
| `seed.py` | 학습 Q&A Seed 데이터 |
| `templates/index.html` | 화면 (목록 / 상세 / 작성 / AI 도우미) |
| `static/board.js` | fetch로 API 호출, textContent로 안전하게 표시 |
| `db_test.py`, `practice.py` | SQLite 연습 코드 (그대로 보존) |

## API

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/posts` | 게시글 목록 (최신순, tags는 배열) |
| GET | `/api/posts/<id>` | 게시글 + 댓글 목록, 없으면 404 |
| POST | `/api/posts` | `{title, body, author, tags}` 게시글 작성, 201 |
| POST | `/api/posts/<id>/comments` | `{body, author}` 댓글 작성, 게시글 없으면 404 |

## DB 구조

- `posts(id, title, body, author, tags, created_at)` — tags는 JSON 문자열로 저장
- `comments(id, post_id → posts.id, body, author, created_at)`

## Day 2에서 쓸 함수 (`database.py`)

- `get_post_with_comments(post_id)` — 게시글 하나 + 댓글
- `list_posts_with_comments()` — 전체 게시글 + 댓글

## 아직 연결되지 않은 기능

AI 요약, AI로 점검, AI 도우미는 화면만 있고 동작하지 않습니다.

## 작성 주체 구분

이 폴더의 코드는 아래처럼 나뉩니다. AI가 작성한 부분을 내가 직접 구현하거나 이해했다고 기록하지 않습니다.

**내가 직접 작성한 코드 (Day 1 실습)**
- `db_test.py`, `practice.py`: SQLite 연결, INSERT/SELECT/WHERE, commit 연습
- `app.py`, `database.py`의 초기 버전: Flask 서버, posts 테이블 생성, `GET /api/posts`, `GET /api/posts/<id>`, `POST /api/posts`
- 학습 기록: 저장소 루트의 `docs/learning/learning-2026-12-11.md`, `learning-2026-12-12.md`

**AI(Claude Code)가 구현한 코드**
- `database.py` 함수 분리, comments 테이블, 태그 JSON 저장·배열 변환
- `app.py` 입력값 검증, 댓글 API, 화면 라우트
- `seed.py`, `templates/index.html`, `static/board.js`
- `requirements.txt`, `.gitignore`, 이 README

AI가 구현한 부분은 아직 직접 학습 기록으로 정리하지 않았습니다.
RAG, MCP, Agent, LLM 연결은 Day 2 이후 직접 구현할 예정이며 이 폴더에는 없습니다.
