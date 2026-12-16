DELETE FROM post_chunks WHERE kind <> 'body';
ALTER TABLE post_chunks DROP COLUMN IF EXISTS kind;
