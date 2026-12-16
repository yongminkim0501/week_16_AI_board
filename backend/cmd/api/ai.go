package main

import (
	"context"
	"log/slog"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/agent"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/boardmcp"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/config"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/embedding"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/httpapi"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/llm"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/rag"
)

func connectAI(ctx context.Context, pool *pgxpool.Pool, posts *post.Repository) (httpapi.AI, func(), error) {
	cfg, err := config.LoadOpenAI()
	if err != nil {
		slog.Warn("AI disabled", "reason", err)
		return httpapi.AI{}, func() {}, nil
	}
	client, err := embedding.NewClient(cfg.Key)
	if err != nil {
		return httpapi.AI{}, nil, err
	}
	model := llm.New(cfg)
	search := rag.NewService(rag.NewRepository(pool), client, model)
	tools, err := boardmcp.New(ctx, posts, model)
	if err != nil {
		return httpapi.AI{}, nil, err
	}
	worker, cancel := context.WithCancel(ctx)
	queue := make(chan string, 128)
	done := make(chan struct{})
	go func() {
		defer close(done)
		for {
			select {
			case <-worker.Done():
				return
			case id := <-queue:
				job, stop := context.WithTimeout(worker, 90*time.Second)
				p, err := posts.Get(job, id)
				if err == nil {
					err = search.Index(job, p)
				}
				stop()
				if err != nil {
					slog.Warn("indexing failed; retry with make embed", "post_id", id, "error", err)
				}
			}
		}
	}()
	enqueue := func(id string) {
		select {
		case queue <- id:
		default:
			slog.Warn("index queue full; retry with make embed", "post_id", id)
		}
	}
	closeAI := func() { cancel(); <-done; tools.Close() }
	return httpapi.AI{RAG: search, Agent: agent.New(pool, search, tools, model), OnWrite: enqueue}, closeAI, nil
}
