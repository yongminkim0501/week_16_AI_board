package main

import (
	"context"
	"fmt"
	"log/slog"
	"os"
	"os/signal"
	"syscall"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/database"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/embedding"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/rag"
)

func main() {
	if err := run(); err != nil {
		slog.Error("post embedding failed", "error", err)
		os.Exit(1)
	}
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	client, err := embedding.NewClientFromEnv()
	if err != nil {
		return err
	}
	db, err := database.Open(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		return err
	}
	defer db.Close()

	posts := post.NewRepository(db)
	chunks := rag.NewRepository(db)
	opts := post.ListOptions{Limit: 50}
	var saved, skipped, vectors int
	for {
		page, total, err := posts.List(ctx, opts)
		if err != nil {
			return err
		}
		for _, p := range page {
			doc := rag.FromPost(p)
			current, err := chunks.IsCurrent(ctx, doc)
			if err != nil {
				return fmt.Errorf("check post %q: %w", p.ID, err)
			}
			if current {
				skipped++
				continue
			}
			if err := doc.Embed(ctx, client); err != nil {
				return fmt.Errorf("embed post %q: %w", p.ID, err)
			}
			if err := chunks.Save(ctx, doc); err != nil {
				return fmt.Errorf("save post %q: %w", p.ID, err)
			}
			saved++
			vectors += len(doc.Chunks)
			slog.Info("post embedded", "post_id", p.ID, "chunks", len(doc.Chunks))
		}
		opts.Offset += len(page)
		if len(page) == 0 || opts.Offset >= total {
			break
		}
	}
	slog.Info("embedding complete", "saved_posts", saved, "skipped_posts", skipped, "saved_chunks", vectors)
	return nil
}
