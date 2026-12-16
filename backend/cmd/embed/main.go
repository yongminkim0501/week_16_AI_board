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
	indexer := rag.NewService(rag.NewRepository(db), client, nil)
	opts := post.ListOptions{Limit: 50}

	for {
		page, total, err := posts.List(ctx, opts)
		if err != nil {
			return err
		}
		for _, p := range page {
			if err := indexer.Index(ctx, p); err != nil {
				return fmt.Errorf("index post %q: %w", p.ID, err)
			}
		}
		opts.Offset += len(page)
		if len(page) == 0 || opts.Offset >= total {
			break
		}
	}
	slog.Info("embedding complete", "checked_posts", opts.Offset)
	return nil
}
