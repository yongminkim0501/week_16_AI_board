// board.js
// HTML + fetch 만으로 게시판 화면을 동작시키는 파일입니다.
// 사용자 입력은 항상 textContent 로 넣어 XSS(스크립트 삽입)를 막습니다. (innerHTML 사용 안 함)

// 화면(section) 목록
const VIEWS = ["list-view", "detail-view", "new-view", "assistant-view"];

// 현재 보고 있는 게시글 번호 (댓글 작성 시 사용)
let currentPostId = null;

/**
 * 입력: viewId - 보여 줄 section 의 id
 * 역할: 해당 화면만 보이고 나머지는 숨깁니다.
 * 반환: 없음
 */
function showView(viewId) {
  VIEWS.forEach((id) => {
    document.getElementById(id).classList.toggle("hidden", id !== viewId);
  });
}

/**
 * 입력: element - 메시지를 표시할 요소, text - 내용, isError - 오류 여부
 * 역할: 성공/오류 메시지를 표시합니다.
 * 반환: 없음
 */
function setMessage(element, text, isError) {
  element.textContent = text;
  element.className = "message " + (isError ? "error" : "ok");
}

/**
 * 입력: url, options - fetch 에 넘길 값
 * 역할: API 를 호출하고 JSON 으로 바꿉니다. 실패 응답이면 서버의 error 메시지로 예외를 던집니다.
 * 반환: Promise<응답 JSON>
 */
async function requestJson(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "요청 실패 (" + response.status + ")");
  }
  return data;
}

/**
 * 입력: tags - 태그 문자열 배열
 * 역할: 태그 배지 요소들을 만듭니다.
 * 반환: DocumentFragment
 */
function makeTags(tags) {
  const fragment = document.createDocumentFragment();
  tags.forEach((tag) => {
    const span = document.createElement("span");
    span.className = "tag";
    span.textContent = "#" + tag;
    fragment.appendChild(span);
  });
  return fragment;
}

/**
 * 입력: 없음
 * 역할: GET /api/posts 로 목록을 받아 제목·작성자·태그·작성일을 표시합니다.
 * 반환: Promise<void>
 */
async function loadPostList() {
  showView("list-view");
  const listElement = document.getElementById("post-list");
  const message = document.getElementById("list-message");
  listElement.replaceChildren();
  message.textContent = "불러오는 중...";

  try {
    const posts = await requestJson("/api/posts");
    message.textContent = "전체 " + posts.length + "개";

    posts.forEach((post) => {
      const item = document.createElement("div");
      item.className = "post-item";

      const link = document.createElement("a");
      link.href = "#/posts/" + post.id;
      link.textContent = post.title;

      const meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = post.author + " · " + post.created_at + " ";
      meta.appendChild(makeTags(post.tags));

      item.append(link, meta);
      listElement.appendChild(item);
    });
  } catch (error) {
    setMessage(message, error.message, true);
  }
}

/**
 * 입력: comment - 댓글 객체 {author, body, created_at}
 * 역할: 댓글 한 개를 표시할 요소를 만듭니다.
 * 반환: HTMLElement
 */
function makeComment(comment) {
  const box = document.createElement("div");
  box.className = "comment";

  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = comment.author + " · " + comment.created_at;

  const body = document.createElement("div");
  body.className = "body";
  body.textContent = comment.body;

  box.append(meta, body);
  return box;
}

/**
 * 입력: postId - 게시글 번호
 * 역할: GET /api/posts/<id> 로 게시글과 댓글을 받아 상세 화면에 표시합니다.
 * 반환: Promise<void>
 */
async function loadPostDetail(postId) {
  showView("detail-view");
  currentPostId = postId;
  document.getElementById("summary-result").textContent = "";
  document.getElementById("comment-message").textContent = "";

  const title = document.getElementById("detail-title");
  try {
    const post = await requestJson("/api/posts/" + postId);
    title.textContent = post.title;
    document.getElementById("detail-author").textContent = post.author;
    document.getElementById("detail-date").textContent = post.created_at;
    document.getElementById("detail-tags").replaceChildren(makeTags(post.tags));
    document.getElementById("detail-body").textContent = post.body;
    document.getElementById("comment-count").textContent = post.comments.length;
    document.getElementById("comment-list").replaceChildren(...post.comments.map(makeComment));
  } catch (error) {
    title.textContent = error.message;
    ["detail-author", "detail-date", "detail-body", "comment-count"].forEach((id) => {
      document.getElementById(id).textContent = "";
    });
    document.getElementById("detail-tags").replaceChildren();
    document.getElementById("comment-list").replaceChildren();
  }
}

/**
 * 입력: event - 댓글 폼 submit 이벤트
 * 역할: POST /api/posts/<id>/comments 로 댓글을 저장하고 상세 화면을 다시 불러옵니다.
 * 반환: Promise<void>
 */
async function submitComment(event) {
  event.preventDefault();
  const message = document.getElementById("comment-message");
  const payload = {
    author: document.getElementById("comment-author").value,
    body: document.getElementById("comment-body").value,
  };

  try {
    await requestJson("/api/posts/" + currentPostId + "/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    document.getElementById("comment-body").value = "";
    await loadPostDetail(currentPostId);
    setMessage(message, "댓글이 등록되었습니다.", false);
  } catch (error) {
    setMessage(message, error.message, true);
  }
}

/**
 * 입력: event - 게시글 폼 submit 이벤트
 * 역할: 입력값을 모아 POST /api/posts 로 저장하고, 저장된 게시글 상세로 이동합니다.
 *       태그는 쉼표로 나눠 배열로 보냅니다.
 * 반환: Promise<void>
 */
async function submitPost(event) {
  event.preventDefault();
  const message = document.getElementById("post-message");
  const payload = {
    title: document.getElementById("post-title").value,
    body: document.getElementById("post-body").value,
    author: document.getElementById("post-author").value,
    tags: document.getElementById("post-tags").value.split(","),
  };

  try {
    const post = await requestJson("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    document.getElementById("post-form").reset();
    message.textContent = "";
    location.hash = "#/posts/" + post.id;
  } catch (error) {
    setMessage(message, error.message, true);
  }
}

/**
 * 입력: 없음
 * 역할: 주소의 # 뒷부분을 보고 알맞은 화면을 보여 줍니다.
 *       #/ → 목록, #/posts/3 → 상세, #/new → 작성, #/assistant → AI 도우미
 * 반환: 없음
 */
function route() {
  const hash = location.hash || "#/";
  const match = hash.match(/^#\/posts\/(\d+)$/);

  if (match) {
    loadPostDetail(Number(match[1]));
  } else if (hash === "#/new") {
    showView("new-view");
  } else if (hash === "#/assistant") {
    showView("assistant-view");
  } else {
    loadPostList();
  }
}

// ----- AI 버튼: 아직 연결되지 않은 기능임을 표시만 합니다 -----
const NOT_CONNECTED = "아직 연결되지 않은 기능입니다. (Day 2 이후 구현 예정)";

document.getElementById("summary-button").addEventListener("click", () => {
  setMessage(document.getElementById("summary-result"), NOT_CONNECTED, true);
});
document.getElementById("check-button").addEventListener("click", () => {
  setMessage(document.getElementById("post-message"), NOT_CONNECTED, true);
});
document.getElementById("assistant-button").addEventListener("click", () => {
  setMessage(document.getElementById("assistant-answer"), NOT_CONNECTED, true);
});

document.getElementById("post-form").addEventListener("submit", submitPost);
document.getElementById("comment-form").addEventListener("submit", submitComment);
window.addEventListener("hashchange", route);
route();
