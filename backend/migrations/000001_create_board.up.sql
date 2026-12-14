CREATE TABLE IF NOT EXISTS posts (
    id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title varchar(100) NOT NULL CHECK (title ~ '[^[:space:]]'),
    body varchar(20000) NOT NULL CHECK (body ~ '[^[:space:]]'),
    author varchar(24) NOT NULL DEFAULT '익명' CHECK (author ~ '[^[:space:]]'),
    tags text[] NOT NULL DEFAULT '{}' CHECK (cardinality(tags) <= 5),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS posts_created_at_id_idx ON posts (created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS comments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id text NOT NULL,
    body varchar(2000) NOT NULL CHECK (body ~ '[^[:space:]]'),
    author varchar(24) NOT NULL DEFAULT '익명' CHECK (author ~ '[^[:space:]]'),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS comments_post_id_created_at_id_idx ON comments (post_id, created_at, id);
