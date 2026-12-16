ALTER TABLE post_chunks
    ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'body'
    CHECK (kind IN ('body', 'metadata', 'comment'));
