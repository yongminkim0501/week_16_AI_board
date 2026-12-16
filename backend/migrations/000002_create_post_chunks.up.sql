CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS post_chunks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id text NOT NULL CHECK (post_id ~ '[^[:space:]]'),
    chunk_index integer NOT NULL CHECK (chunk_index >= 0),
    content text NOT NULL CHECK (content ~ '[^[:space:]]'),
    embedding vector(1536) NOT NULL,
    UNIQUE (post_id, chunk_index)
);
