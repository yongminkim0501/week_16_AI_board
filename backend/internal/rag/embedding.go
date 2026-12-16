package rag

import (
	"context"
	"fmt"
	"log/slog"
	"slices"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

func (s *Service) Index(ctx context.Context, p post.Post) error {
	doc := FromPost(p)
	pending, current, err := s.repo.changes(ctx, doc)
	if err != nil || current {
		return err
	}
	for batch := range slices.Chunk(pending, 32) {
		inputs := make([]string, len(batch))
		for i, c := range batch {
			inputs[i] = c.Text
		}
		vectors, err := s.client.Embed(ctx, inputs)
		if err != nil {
			return fmt.Errorf("embed chunks: %w", err)
		}
		for i := range batch {
			batch[i].Embedding = vectors[i]
		}
	}
	if err := s.repo.save(ctx, p, pending, len(doc.Chunks)); err != nil {
		return fmt.Errorf("save chunks: %w", err)
	}
	slog.Info("post indexed", "post_id", p.ID, "embedded", len(pending), "total", len(doc.Chunks))
	return nil
}
