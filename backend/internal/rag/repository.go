package rag

import (
	"context"
	"errors"
	"fmt"
	"slices"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

func (r *Repository) changes(ctx context.Context, doc Document) ([]Chunk, bool, error) {
	rows, err := r.db.Query(ctx, `
		SELECT chunk_index, kind, content FROM post_chunks WHERE post_id = $1`, doc.PostID)
	if err != nil {
		return nil, false, err
	}
	defer rows.Close()

	matched := make([]bool, len(doc.Chunks))
	var removed bool
	for rows.Next() {
		var index int
		var kind, text string
		if err := rows.Scan(&index, &kind, &text); err != nil {
			return nil, false, err
		}
		if index >= len(doc.Chunks) {
			removed = true
			continue
		}
		c := doc.Chunks[index]
		matched[index] = kind == c.Kind && text == c.Text
	}
	if err := rows.Err(); err != nil {
		return nil, false, err
	}

	var pending []Chunk
	for i, c := range doc.Chunks {
		if !matched[i] {
			pending = append(pending, c)
		}
	}
	return pending, len(pending) == 0 && !removed, nil
}

func (r *Repository) save(ctx context.Context, p post.Post, pending []Chunk, count int) error {
	var batch pgx.Batch
	for _, c := range pending {
		batch.Queue(`
			INSERT INTO post_chunks (post_id, chunk_index, kind, content, embedding)
			VALUES ($1, $2, $3, $4, $5::real[]::vector)
			ON CONFLICT (post_id, chunk_index) DO UPDATE
			SET kind = EXCLUDED.kind, content = EXCLUDED.content, embedding = EXCLUDED.embedding`,
			p.ID, c.Index, c.Kind, c.Text, c.Embedding)
	}
	batch.Queue(`DELETE FROM post_chunks WHERE post_id = $1 AND chunk_index >= $2`, p.ID, count)

	return pgx.BeginFunc(ctx, r.db, func(tx pgx.Tx) error {
		var title, body string
		var tags []string
		err := tx.QueryRow(ctx, `
			SELECT title, body, tags FROM posts WHERE id = $1 FOR UPDATE`, p.ID).
			Scan(&title, &body, &tags)
		if err != nil {
			return fmt.Errorf("lock post: %w", err)
		}
		if title != p.Title || body != p.Body || !slices.Equal(tags, p.Tags) {
			return errors.New("post changed during embedding")
		}

		var comments []string
		err = tx.QueryRow(ctx, `
			SELECT ARRAY(SELECT body FROM comments WHERE post_id = $1 ORDER BY created_at, id)`, p.ID).
			Scan(&comments)
		if err != nil {
			return err
		}
		if !slices.EqualFunc(comments, p.Comments, func(body string, c post.Comment) bool { return body == c.Body }) {
			return errors.New("comments changed during embedding")
		}
		return tx.SendBatch(ctx, &batch).Close()
	})
}

func (r *Repository) search(ctx context.Context, vector []float32, limit int, minScore float64) ([]Hit, error) {
	rows, err := r.db.Query(ctx, `
		WITH nearest AS (
			SELECT c.post_id, c.chunk_index, p.title,
				CASE WHEN c.kind = 'metadata' THEN c.content || E'\n' || left(p.body, 1200)
					ELSE c.content END AS content,
				1 - (c.embedding <=> $1::real[]::vector) AS score
			FROM post_chunks c JOIN posts p ON p.id = c.post_id
			ORDER BY c.embedding <=> $1::real[]::vector, c.post_id, c.chunk_index
			LIMIT $2
		)
		SELECT post_id, title, content, score
		FROM nearest
		WHERE score >= $3
		ORDER BY score DESC, post_id, chunk_index`, vector, limit, minScore)
	if err != nil {
		return nil, fmt.Errorf("search post chunks: %w", err)
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[Hit])
}
