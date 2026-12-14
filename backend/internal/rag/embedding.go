package rag

import (
	"context"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/embedding"
)

func (d *Document) Embed(ctx context.Context, client *embedding.Client) error {
	if len(d.Chunks) == 0 {
		return nil
	}
	inputs := make([]string, len(d.Chunks))
	for i, chunk := range d.Chunks {
		inputs[i] = chunk.Text
	}
	vectors, err := client.Embed(ctx, inputs)
	if err != nil {
		return err
	}
	for i := range d.Chunks {
		d.Chunks[i].Embedding = vectors[i]
	}
	return nil
}
