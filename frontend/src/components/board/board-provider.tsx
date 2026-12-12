"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { examplePosts } from "@/lib/example-posts";
import type { Post, Comment } from "@/types/post";

type BoardState = {
  posts: Post[];
  addPost: (post: Post) => void;
  addComment: (postId: string, comment: Comment) => void;
};
const BoardContext = createContext<BoardState | null>(null);
export function BoardProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState(examplePosts);
  return (
    <BoardContext.Provider
      value={{
        posts,
        addPost: (post) => setPosts((current) => [post, ...current]),
        addComment: (postId, comment) =>
          setPosts((current) =>
            current.map((post) =>
              post.id === postId
                ? { ...post, comments: [...post.comments, comment] }
                : post,
            ),
          ),
      }}
    >
      {children}
    </BoardContext.Provider>
  );
}
export function useBoard() {
  const context = useContext(BoardContext);
  if (!context) throw new Error("BoardProvider is required");
  return context;
}
