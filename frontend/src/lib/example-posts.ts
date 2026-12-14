import { describePost } from "./post-markdown";
import posts from "@/data/posts.json";
import type { Post } from "@/types/post";
import { normalizeTimestamp } from "./post-display";

export type ExamplePost = Pick<Post, "id" | "tags" | "title"> & {
  excerpt: string;
};

const seedPosts: Post[] = posts;
export const examplePosts: ExamplePost[] = [...seedPosts]
  .sort(
    (left, right) =>
      Date.parse(normalizeTimestamp(right.created_at)) -
      Date.parse(normalizeTimestamp(left.created_at)),
  )
  .map(({ id, title, tags, body }) => ({
    id,
    title,
    tags,
    excerpt: describePost(body, 220).excerpt,
  }));
