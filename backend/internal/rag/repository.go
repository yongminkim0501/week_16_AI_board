package rag

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/embedding"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

func (r *Repository) IsCurrent(ctx context.Context, doc Document) (bool, error) {
	rows, err := r.db.Query(ctx, `
		SELECT chunk_index, content FROM post_chunks
		WHERE post_id = $1 ORDER BY chunk_index`, doc.PostID)
	if err != nil {
		return false, err
	}
	defer rows.Close()

	n := 0
	for rows.Next() {
		var index int
		var content string
		if err := rows.Scan(&index, &content); err != nil {
			return false, err
		}
		if n >= len(doc.Chunks) || index != n || content != doc.Chunks[n].Text {
			return false, nil
		}
		n++
	}
	return n > 0 && n == len(doc.Chunks), rows.Err()
}

func (r *Repository) Save(ctx context.Context, doc Document) error {
	if len(doc.Chunks) == 0 {
		return errors.New("document has no chunks")
	}

	var body strings.Builder
	var batch pgx.Batch
	for i, chunk := range doc.Chunks {
		if chunk.PostID != doc.PostID || chunk.Index != i || len(chunk.Embedding) != embedding.Dimensions {
			return fmt.Errorf("invalid chunk %d", i)
		}
		body.WriteString(chunk.Text)
		batch.Queue(`
			INSERT INTO post_chunks (post_id, chunk_index, content, embedding)
			VALUES ($1, $2, $3, $4::real[]::vector)
			ON CONFLICT (post_id, chunk_index) DO UPDATE
			SET content = EXCLUDED.content, embedding = EXCLUDED.embedding`,
			doc.PostID, i, chunk.Text, chunk.Embedding)
	}
	batch.Queue(`DELETE FROM post_chunks WHERE post_id = $1 AND chunk_index >= $2`,
		doc.PostID, len(doc.Chunks))

	return pgx.BeginFunc(ctx, r.db, func(tx pgx.Tx) error {
		var currentBody string
		err := tx.QueryRow(ctx, `SELECT body FROM posts WHERE id = $1 FOR UPDATE`, doc.PostID).Scan(&currentBody)
		if err != nil {
			return fmt.Errorf("lock post: %w", err)
		}
		if currentBody != body.String() {
			return errors.New("post body changed during embedding")
		}
		return tx.SendBatch(ctx, &batch).Close()
	})
}
