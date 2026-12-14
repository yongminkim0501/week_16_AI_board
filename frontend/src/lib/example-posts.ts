import posts from "@/data/posts.json";
import type { Post } from "@/types/post";
import { normalizeTimestamp } from "./post-display";

const seedPosts: Post[] = posts;
export const examplePosts = [...seedPosts].sort(
  (left, right) =>
    Date.parse(normalizeTimestamp(right.created_at)) -
    Date.parse(normalizeTimestamp(left.created_at)),
);
