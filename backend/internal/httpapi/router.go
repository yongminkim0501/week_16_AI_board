package httpapi

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

type PostStore interface {
	List(context.Context, post.ListOptions) ([]post.Post, int, error)
	Get(context.Context, string) (post.Post, error)
	Create(context.Context, post.CreatePostInput) (post.Post, error)
	AddComment(context.Context, string, post.CreateCommentInput) (post.Comment, error)
}

func NewRouter(posts PostStore, ai AI) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", healthCheck)

	ai.register(mux)
	h := postHandler{store: posts, onWrite: ai.OnWrite}
	mux.HandleFunc("GET /api/posts", h.withStore(h.list))
	mux.HandleFunc("GET /api/posts/{id}", h.withStore(h.detail))
	mux.HandleFunc("POST /api/posts", h.withStore(h.create))
	mux.HandleFunc("POST /api/posts/{id}/comments", h.withStore(h.comment))
	return mux
}

func healthCheck(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	fmt.Fprintln(w, "OK")
}

func (h postHandler) withStore(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		if !validParam(r.PathValue("id")) {
			writeError(w, http.StatusBadRequest, "게시글 ID를 확인해 주세요.")
			return
		}
		if h.store == nil {
			writeError(w, http.StatusServiceUnavailable, "게시판 데이터베이스에 연결되지 않았어요.")
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		defer cancel()
		next(w, r.WithContext(ctx))
	}
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	data, err := json.Marshal(value)
	if err != nil {
		slog.Error("encode JSON response", "error", err)
		status = http.StatusInternalServerError
		data = []byte(`{"error":"응답을 만들 수 없어요."}`)
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if _, err := w.Write(data); err != nil {
		slog.Error("write JSON response", "error", err)
	}
}
