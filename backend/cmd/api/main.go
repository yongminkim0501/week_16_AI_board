package main

import (
	"context"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/database"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/httpapi"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

func main() {
	if err := run(); err != nil {
		slog.Error("API server stopped", "error", err)
		os.Exit(1)
	}
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	var posts httpapi.PostStore
	var ai httpapi.AI
	if url := os.Getenv("DATABASE_URL"); url != "" {
		pool, err := database.Open(ctx, url)
		if err != nil {
			return err
		}
		defer pool.Close()
		repo := post.NewRepository(pool)
		posts = repo
		services, closeAI, err := connectAI(ctx, pool, repo)
		if err != nil {
			return err
		}
		defer closeAI()
		ai = services
	} else {
		slog.Warn("DATABASE_URL is unset, posts are unavailable")
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	server := &http.Server{
		Addr:              net.JoinHostPort(os.Getenv("API_HOST"), port),
		Handler:           httpapi.NewRouter(posts, ai),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      115 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	listener, err := net.Listen("tcp", server.Addr)
	if err != nil {
		return err
	}
	slog.Info("API server listening", "address", listener.Addr())
	serverErr := make(chan error, 1)
	go func() { serverErr <- server.Serve(listener) }()

	select {
	case err := <-serverErr:
		return err
	case <-ctx.Done():
		stop()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return server.Shutdown(shutdownCtx)
	}
}
