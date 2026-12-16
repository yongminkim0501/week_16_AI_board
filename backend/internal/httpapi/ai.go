package httpapi

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/agent"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/rag"
)

type AI struct {
	RAG     *rag.Service
	Agent   *agent.Service
	OnWrite func(string)
}

type question struct {
	Question string `json:"question"`
}

func (q *question) Normalize() error {
	q.Question = strings.TrimSpace(q.Question)
	if !validParam(q.Question) || q.Question == "" || len(q.Question) > 6000 {
		return errors.New("질문을 1~6,000바이트로 입력해 주세요.")
	}
	return nil
}

func (ai AI) register(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/rag/ask", func(w http.ResponseWriter, r *http.Request) {
		var input question
		if !readInput(w, r, &input) {
			return
		}
		if ai.RAG == nil {
			aiUnavailable(w)
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 75*time.Second)
		defer cancel()
		answer, err := ai.RAG.Ask(ctx, input.Question)
		writeAI(w, r, answer, err)
	})
	mux.HandleFunc("POST /api/agent/run", func(w http.ResponseWriter, r *http.Request) {
		var input agent.Request
		if !readInput(w, r, &input) {
			return
		}
		if ai.Agent == nil {
			aiUnavailable(w)
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 100*time.Second)
		defer cancel()
		answer, err := ai.Agent.Run(ctx, input)
		writeAI(w, r, answer, err)
	})
}

func aiUnavailable(w http.ResponseWriter) {
	writeError(w, http.StatusServiceUnavailable, "AI가 준비되지 않았어요. 서버의 DB와 OpenAI 설정을 확인해 주세요.")
}

func writeAI(w http.ResponseWriter, r *http.Request, result any, err error) {
	if err != nil {
		slog.ErrorContext(r.Context(), "AI request failed", "route", r.Pattern, "error", err)
		if errors.Is(err, context.DeadlineExceeded) {
			writeError(w, http.StatusGatewayTimeout, "응답 시간이 길어졌어요. 잠시 후 다시 시도해 주세요.")
		} else {
			writeError(w, http.StatusBadGateway, "AI 요청을 처리하지 못했어요. 서버 로그를 확인해 주세요.")
		}
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, result)
}
