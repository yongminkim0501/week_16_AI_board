"""
database.py
SQLite 관련 기능만 모아 둔 파일입니다.
HTTP 요청 처리(app.py)와 분리해 두었기 때문에,
Day 2 이후 RAG/MCP/Agent 코드에서도 이 함수들을 그대로 import 해서 쓸 수 있습니다.

직접 실행하면(python database.py) 테이블을 만들고 종료합니다.
"""
import json
import os
import sqlite3
from datetime import datetime

# 실행 위치(cwd)와 상관없이 항상 이 파일 옆의 board.db 를 사용
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "board.db")


def now_text():
    """
    입력: 없음
    역할: 현재 시각을 컴퓨터의 현지 시간 기준 "YYYY-MM-DD HH:MM:SS" 문자열로 만듭니다.
          (SQLite 의 CURRENT_TIMESTAMP 는 UTC라서 Seed 데이터와 시간대가 달라지므로 직접 넣습니다)
    반환: str
    """
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def get_connection():
    """
    입력: 없음
    역할: board.db 에 연결하고, 결과를 dict처럼 꺼낼 수 있게 row_factory 를 설정합니다.
          외래 키(comments.post_id -> posts.id) 검사도 켭니다.
    반환: sqlite3.Connection
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    """
    입력: 없음
    역할: posts, comments 테이블이 없을 때만 만듭니다 (IF NOT EXISTS).
          기존 테이블과 데이터는 건드리지 않습니다.
    반환: 없음
    """
    conn = get_connection()
    cursor = conn.cursor()

    # 게시글 테이블 (기존 구조 그대로)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            author TEXT NOT NULL,
            tags TEXT DEFAULT '[]',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # 댓글 테이블: post_id 로 어떤 게시글의 댓글인지 연결 (1:N 관계)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            body TEXT NOT NULL,
            author TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (post_id) REFERENCES posts(id)
        )
    """)

    conn.commit()
    conn.close()


def _parse_tags(tags_text):
    """
    입력: DB에 저장된 tags 문자열 (예: '["RAG", "LLM"]')
    역할: JSON 문자열을 파이썬 리스트로 바꿉니다. 형식이 깨져 있으면 빈 리스트로 처리합니다.
    반환: list[str]
    """
    try:
        tags = json.loads(tags_text or "[]")
    except (TypeError, json.JSONDecodeError):
        return []
    return tags if isinstance(tags, list) else []


def _post_row_to_dict(row):
    """
    입력: posts 테이블의 sqlite3.Row 한 줄
    역할: dict 로 바꾸고 tags 를 문자열이 아닌 배열로 변환합니다.
    반환: dict (id, title, body, author, tags, created_at)
    """
    post = dict(row)
    post["tags"] = _parse_tags(post.get("tags"))
    return post


def list_posts():
    """
    입력: 없음
    역할: 모든 게시글을 최신순으로 가져옵니다. (목록 화면용, 댓글 제외)
    반환: list[dict]
    """
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM posts ORDER BY created_at DESC, id DESC"
    ).fetchall()
    conn.close()
    return [_post_row_to_dict(row) for row in rows]


def get_comments(post_id):
    """
    입력: post_id (int) - 게시글 번호
    역할: 해당 게시글의 댓글을 작성 순서대로 가져옵니다.
    반환: list[dict] (id, post_id, body, author, created_at)
    """
    conn = get_connection()
    rows = conn.execute(
        "SELECT * FROM comments WHERE post_id = ? ORDER BY created_at, id",
        (post_id,),
    ).fetchall()
    conn.close()
    return [dict(row) for row in rows]


def get_post_with_comments(post_id):
    """
    입력: post_id (int) - 게시글 번호
    역할: 게시글 하나의 제목/본문/작성자/태그/작성일과 댓글 목록을 한 번에 가져옵니다.
          Day 2 이후 RAG 문서 변환, MCP Tool 등에서 그대로 재사용할 수 있는 함수입니다.
    반환: dict (게시글 필드 + "comments": list[dict]) / 게시글이 없으면 None
    """
    conn = get_connection()
    row = conn.execute("SELECT * FROM posts WHERE id = ?", (post_id,)).fetchone()
    conn.close()

    if row is None:
        return None

    post = _post_row_to_dict(row)
    post["comments"] = get_comments(post_id)
    return post


def list_posts_with_comments():
    """
    입력: 없음
    역할: 모든 게시글을 댓글까지 포함해 가져옵니다.
          (Day 2에서 전체 게시글을 RAG 문서로 바꿀 때 사용)
    반환: list[dict]
    """
    posts = list_posts()
    for post in posts:
        post["comments"] = get_comments(post["id"])
    return posts


def create_post(title, body, author, tags, created_at=None):
    """
    입력: title, body, author (str), tags (list[str]), created_at (str, 생략하면 현재 시각)
    역할: 게시글을 저장합니다. tags 는 JSON 문자열로 바꿔 저장합니다.
          값 검증은 호출하는 쪽(app.py)에서 끝낸 상태라고 가정합니다.
    반환: 새로 만든 게시글의 id (int)
    """
    conn = get_connection()
    cursor = conn.cursor()
    tags_text = json.dumps(tags, ensure_ascii=False)

    if created_at is None:
        created_at = now_text()

    cursor.execute(
        "INSERT INTO posts (title, body, author, tags, created_at) VALUES (?, ?, ?, ?, ?)",
        (title, body, author, tags_text, created_at),
    )

    conn.commit()
    new_id = cursor.lastrowid
    conn.close()
    return new_id


def post_exists(post_id):
    """
    입력: post_id (int)
    역할: 해당 번호의 게시글이 있는지 확인합니다.
    반환: bool
    """
    conn = get_connection()
    row = conn.execute("SELECT 1 FROM posts WHERE id = ?", (post_id,)).fetchone()
    conn.close()
    return row is not None


def find_post_id(title, author):
    """
    입력: title, author (str)
    역할: 같은 제목·작성자의 게시글이 이미 있는지 찾습니다. (seed.py 중복 방지용)
    반환: 게시글 id (int) / 없으면 None
    """
    conn = get_connection()
    row = conn.execute(
        "SELECT id FROM posts WHERE title = ? AND author = ?", (title, author)
    ).fetchone()
    conn.close()
    return row["id"] if row else None


def create_comment(post_id, body, author, created_at=None):
    """
    입력: post_id (int), body, author (str), created_at (str, 생략하면 현재 시각)
    역할: 댓글을 저장합니다. 게시글 존재 여부는 호출하는 쪽에서 먼저 확인합니다.
    반환: 새로 만든 댓글 dict
    """
    conn = get_connection()
    cursor = conn.cursor()

    if created_at is None:
        created_at = now_text()

    cursor.execute(
        "INSERT INTO comments (post_id, body, author, created_at) VALUES (?, ?, ?, ?)",
        (post_id, body, author, created_at),
    )

    conn.commit()
    comment_id = cursor.lastrowid
    row = conn.execute("SELECT * FROM comments WHERE id = ?", (comment_id,)).fetchone()
    conn.close()
    return dict(row)


if __name__ == "__main__":
    init_db()
    print("데이터베이스 생성 완료")
