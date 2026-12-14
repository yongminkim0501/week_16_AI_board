import type { Comment, Post } from "@/types/post";

export class BoardError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function errorMessage(error: unknown) {
  return error instanceof BoardError
    ? error.message
    : "게시판에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

async function request(path: string, options: RequestInit) {
  const response = await fetch(`/api/posts${path}`, {
    cache: "no-store",
    ...options,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new BoardError(
      response.status,
      body?.error || "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.",
    );
  }
  return response;
}

export async function listPosts(params: URLSearchParams, signal: AbortSignal) {
  const response = await request(`?${params}`, { signal });
  const posts: Post[] = await response.json();
  const total = Number(response.headers.get("X-Total-Count") ?? posts.length);
  return { posts, total };
}

export async function getPost(id: string, signal: AbortSignal): Promise<Post> {
  const response = await request(`/${encodeURIComponent(id)}`, { signal });
  return response.json();
}

async function save<T>(path: string, payload: object): Promise<T> {
  const response = await request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return response.json();
}

export function createPost(
  input: Pick<Post, "title" | "body" | "author" | "tags">,
) {
  return save<Post>("", input);
}

export function createComment(
  id: string,
  input: Pick<Comment, "body" | "author">,
) {
  return save<Comment>(`/${encodeURIComponent(id)}/comments`, input);
}
