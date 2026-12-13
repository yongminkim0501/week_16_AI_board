"""
app.py
HTTP 요청 처리(Flask)만 담당하는 파일입니다.
DB 작업은 database.py 의 함수를 호출해서 처리합니다.

실행: python app.py  →  http://127.0.0.1:5000
"""
from flask import Flask, jsonify, render_template, request

import database

app = Flask(__name__)
app.json.ensure_ascii = False

# 입력값 길이 제한 (너무 긴 값이 저장되지 않도록)
MAX_TITLE = 200
MAX_BODY = 10000
MAX_AUTHOR = 50
MAX_TAG = 30
MAX_TAG_COUNT = 10
MAX_COMMENT = 2000

# 서버 시작 시 테이블이 없으면 생성 (기존 데이터는 유지)
database.init_db()


def _clean_text(data, key, label, max_len):
    """
    입력: data (dict) - 요청 JSON, key - 꺼낼 필드 이름, label - 오류 메시지에 쓸 한글 이름, max_len - 최대 길이
    역할: 문자열인지, 비어 있지 않은지, 너무 길지 않은지 검사하고 앞뒤 공백을 제거합니다.
    반환: (정리된 값, None) 또는 (None, 오류 메시지)
    """
    value = data.get(key)
    if not isinstance(value, str) or not value.strip():
        return None, f"{label}을(를) 입력하세요."
    value = value.strip()
    if len(value) > max_len:
        return None, f"{label}은(는) {max_len}자 이하로 입력하세요."
    return value, None


def _clean_tags(raw_tags):
    """
    입력: raw_tags - 배열(["RAG", "LLM"]) 또는 쉼표 문자열("RAG, LLM") 또는 None
    역할: 태그를 문자열 리스트로 정리합니다. 빈 값과 중복은 제거합니다.
    반환: (태그 리스트, None) 또는 (None, 오류 메시지)
    """
    if raw_tags is None:
        return [], None
    if isinstance(raw_tags, str):
        raw_tags = raw_tags.split(",")
    if not isinstance(raw_tags, list):
        return None, "태그는 배열 또는 쉼표로 구분한 문자열이어야 합니다."

    tags = []
    for tag in raw_tags:
        if not isinstance(tag, str):
            return None, "태그는 문자열이어야 합니다."
        tag = tag.strip()
        if not tag:
            continue
        if len(tag) > MAX_TAG:
            return None, f"태그는 {MAX_TAG}자 이하로 입력하세요."
        if tag not in tags:
            tags.append(tag)

    if len(tags) > MAX_TAG_COUNT:
        return None, f"태그는 최대 {MAX_TAG_COUNT}개까지 입력할 수 있습니다."
    return tags, None


def validate_post(data):
    """
    입력: data - 게시글 작성 요청 JSON
    역할: 제목, 본문, 작성자, 태그를 검증합니다.
    반환: (정리된 dict, None) 또는 (None, 오류 메시지)
    """
    if not isinstance(data, dict):
        return None, "JSON 형식으로 요청하세요."

    title, error = _clean_text(data, "title", "제목", MAX_TITLE)
    if error:
        return None, error
    body, error = _clean_text(data, "body", "본문", MAX_BODY)
    if error:
        return None, error
    author, error = _clean_text(data, "author", "작성자", MAX_AUTHOR)
    if error:
        return None, error
    tags, error = _clean_tags(data.get("tags"))
    if error:
        return None, error

    return {"title": title, "body": body, "author": author, "tags": tags}, None


def validate_comment(data):
    """
    입력: data - 댓글 작성 요청 JSON
    역할: 댓글 본문과 작성자를 검증합니다.
    반환: (정리된 dict, None) 또는 (None, 오류 메시지)
    """
    if not isinstance(data, dict):
        return None, "JSON 형식으로 요청하세요."

    body, error = _clean_text(data, "body", "댓글 내용", MAX_COMMENT)
    if error:
        return None, error
    author, error = _clean_text(data, "author", "작성자", MAX_AUTHOR)
    if error:
        return None, error

    return {"body": body, "author": author}, None


@app.get("/")
def index():
    """
    입력: 없음
    역할: 게시판 화면(templates/index.html)을 돌려줍니다.
    반환: HTML
    """
    return render_template("index.html")


@app.get("/api/posts")
def get_posts():
    """
    입력: 없음
    역할: 전체 게시글 목록을 최신순으로 반환합니다.
    반환: 게시글 배열 JSON (tags 는 배열)
    """
    return jsonify(database.list_posts())


@app.get("/api/posts/<int:post_id>")
def get_post(post_id):
    """
    입력: post_id - URL의 게시글 번호
    역할: 게시글 하나와 댓글 목록을 함께 반환합니다.
    반환: 게시글 JSON (comments 포함) / 없으면 404
    """
    post = database.get_post_with_comments(post_id)
    if post is None:
        return jsonify({"error": "게시글이 없습니다."}), 404
    return jsonify(post)


@app.post("/api/posts")
def create_post():
    """
    입력: JSON {title, body, author, tags}
    역할: 입력값을 검증한 뒤 게시글을 저장합니다.
    반환: 저장된 게시글 JSON + 201 / 검증 실패 시 400
    """
    post, error = validate_post(request.get_json(silent=True))
    if error:
        return jsonify({"error": error}), 400

    post_id = database.create_post(post["title"], post["body"], post["author"], post["tags"])
    return jsonify(database.get_post_with_comments(post_id)), 201


@app.post("/api/posts/<int:post_id>/comments")
def create_comment(post_id):
    """
    입력: post_id - URL의 게시글 번호, JSON {body, author}
    역할: 게시글이 있으면 댓글을 저장합니다.
    반환: 저장된 댓글 JSON + 201 / 게시글 없음 404 / 검증 실패 400
    """
    if not database.post_exists(post_id):
        return jsonify({"error": "게시글이 없습니다."}), 404

    comment, error = validate_comment(request.get_json(silent=True))
    if error:
        return jsonify({"error": error}), 400

    saved = database.create_comment(post_id, comment["body"], comment["author"])
    return jsonify(saved), 201


if __name__ == "__main__":
    app.run(debug=True)
