export type Comment = {
  id?: string;
  author: string;
  body: string;
  created_at: string;
};

export type Post = {
  id: string;
  title: string;
  body: string;
  author: string;
  tags: string[];
  comments: Comment[];
  created_at: string;
};
