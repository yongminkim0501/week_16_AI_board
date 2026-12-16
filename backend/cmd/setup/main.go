package main

import (
	"context"
	"fmt"
	"log/slog"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/database"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

func main() {
	if err := setup(); err != nil {
		slog.Error("board setup failed", "error", err)
		os.Exit(1)
	}
}

func setup() error {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	posts, err := post.LoadPosts("../frontend/src/data/posts.json")
	if err != nil {
		return err
	}
	if len(posts) < 30 {
		return fmt.Errorf("expected at least 30 seed posts, got %d", len(posts))
	}

	pool, err := database.Open(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer pool.Close()

	var inserted, comments int
	err = pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error {
		for _, path := range []string{
			"migrations/000001_create_board.up.sql",
			"migrations/000002_create_post_chunks.up.sql",
			"migrations/000003_chunk_kind.up.sql",
			"migrations/000004_agent_runs.up.sql",
		} {
			migration, err := os.ReadFile(path)
			if err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, string(migration)); err != nil {
				return fmt.Errorf("apply %s: %w", path, err)
			}
		}
		for _, p := range posts {
			added, err := seedPost(ctx, tx, p)
			if err != nil {
				return fmt.Errorf("seed post %q: %w", p.ID, err)
			}
			if added {
				inserted++
				comments += len(p.Comments)
			}
		}
		return nil
	})
	if err != nil {
		return err
	}
	slog.Info("board setup complete", "inserted_posts", inserted, "inserted_comments", comments)
	return nil
}

func seedPost(ctx context.Context, tx pgx.Tx, p post.Post) (bool, error) {
	if p.ID == "" || p.CreatedAt.IsZero() {
		return false, fmt.Errorf("missing id or created_at")
	}
	tag, err := tx.Exec(ctx, `
		INSERT INTO posts (id, title, body, author, tags, created_at)
		VALUES ($1, $2, $3, $4, $5, $6)
		ON CONFLICT (id) DO NOTHING`,
		p.ID, p.Title, p.Body, p.Author, p.Tags, p.CreatedAt.Time)
	if err != nil || tag.RowsAffected() == 0 {
		return false, err
	}

	for _, comment := range p.Comments {
		if comment.CreatedAt.Before(p.CreatedAt.Time) {
			return false, fmt.Errorf("comment predates post")
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO comments (post_id, author, body, created_at)
			VALUES ($1, $2, $3, $4)`,
			p.ID, comment.Author, comment.Body, comment.CreatedAt.Time)
		if err != nil {
			return false, err
		}
	}
	return true, nil
}
