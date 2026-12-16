package agent

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/boardmcp"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/rag"
)

type Request struct {
	Question string   `json:"question"`
	Intent   string   `json:"intent,omitempty"`
	PostID   string   `json:"post_id,omitempty"`
	Title    string   `json:"title,omitempty"`
	Tags     []string `json:"tags,omitempty"`
}

func (q *Request) Normalize() error {
	q.Question = strings.TrimSpace(q.Question)
	q.PostID = strings.TrimSpace(q.PostID)
	q.Title = strings.TrimSpace(q.Title)
	if q.Question == "" || !valid(q.Question, 20000) || !valid(q.Title, 100) || !valid(q.PostID, 200) || len(q.Tags) > 5 {
		return errors.New("질문은 1~20,000자, 제목은 100자, 태그는 5개까지 입력해 주세요.")
	}
	for _, t := range q.Tags {
		if !valid(t, 120) {
			return errors.New("태그를 확인해 주세요.")
		}
	}
	if q.Intent != "" && !knownIntent(q.Intent) {
		return errors.New("지원하지 않는 요청 유형이에요.")
	}
	return nil
}

func valid(text string, limit int) bool {
	return !strings.ContainsRune(text, 0) && utf8.RuneCountInString(text) <= limit
}
func knownIntent(s string) bool {
	return s == "qa" || s == "duplicate" || s == "writing" || s == "summary"
}

type Result struct {
	Answer     string       `json:"answer"`
	Sources    []rag.Source `json:"sources"`
	Intent     string       `json:"intent"`
	Tools      []string     `json:"tools"`
	RunID      string       `json:"run_id"`
	Duplicate  string       `json:"duplicate,omitempty"`
	Suggestion string       `json:"suggestion,omitempty"`
	Title      string       `json:"title,omitempty"`
	Tags       []string     `json:"tags,omitempty"`
	Failures   []string     `json:"failures,omitempty"`
}

type Retriever interface {
	Search(context.Context, string) ([]rag.Hit, error)
	Ask(context.Context, string) (rag.Answer, error)
}

type Tools interface {
	GetPost(context.Context, string) (post.Post, error)
	SearchPosts(context.Context, string, string, int) ([]post.Post, error)
	SuggestTags(context.Context, string, string) ([]string, error)
	SummarizeThread(context.Context, string) (boardmcp.Summary, error)
}

type Service struct {
	db     *pgxpool.Pool
	search Retriever
	tools  Tools
	model  Planner
}

func New(db *pgxpool.Pool, search Retriever, tools Tools, model Planner) *Service {
	return &Service{db: db, search: search, tools: tools, model: model}
}

const maxCalls = 5

type step struct {
	Name    string `json:"name"`
	OK      bool   `json:"ok"`
	Elapsed int64  `json:"elapsed_ms"`
}

type run struct {
	targetID     string
	result       Result
	steps        []step
	called       map[string]bool
	observations []observation
	sources      map[string]string
	matches      map[string]bool
	fetched      map[string]bool
	attempted    map[string]bool
}

func (r *run) call(name, key string, fn func() error) bool {
	switch {
	case len(r.result.Tools) >= maxCalls:
		r.result.Failures = append(r.result.Failures, name+" 호출 횟수 제한에 도달했어요.")
	case r.called[name+"\x00"+key]:
		r.result.Failures = append(r.result.Failures, name+"의 동일한 요청은 한 번만 실행해요.")
	default:
		r.called[name+"\x00"+key] = true
		r.attempted[name] = true
		r.result.Tools = append(r.result.Tools, name)
		return r.step(name, fn)
	}
	r.steps = append(r.steps, step{Name: name})
	return false
}

func (r *run) step(name string, fn func() error) bool {
	start := time.Now()
	err := fn()
	r.steps = append(r.steps, step{Name: name, OK: err == nil, Elapsed: time.Since(start).Milliseconds()})
	if err == nil {
		return true
	}
	reason := map[string]string{
		"decide":           "다음 행동을 결정하지 못했어요.",
		"rag_search":       "유사 글을 검색하지 못해 중복 여부를 판단할 수 없어요.",
		"rag_ask":          "게시글 검색이나 답변 생성에 실패했어요.",
		"get_post":         "참고 게시글의 상세 정보를 불러오지 못했어요.",
		"search_posts":     "게시글을 조회하지 못했어요.",
		"summarize_thread": "본문과 댓글 요약을 생성하지 못했어요.",
		"suggest_tags":     "추천 태그를 생성하지 못했어요.",
	}[name]
	switch {
	case errors.Is(err, post.ErrNotFound):
		reason = "해당 게시글을 찾을 수 없어요."
	case errors.Is(err, context.DeadlineExceeded), errors.Is(err, context.Canceled):
		reason = "요청 시간이 초과되었거나 취소됐어요."
	}
	r.result.Failures = append(r.result.Failures, name+" · "+reason)
	slog.Warn("agent step failed", "step", name, "error", err)
	return false
}

func (s *Service) Run(ctx context.Context, q Request) (Result, error) {
	start := time.Now()
	r := &run{
		targetID: q.PostID,
		called:   make(map[string]bool), sources: make(map[string]string), matches: make(map[string]bool),
		fetched: make(map[string]bool), attempted: make(map[string]bool),
	}
	out := &r.result
	out.Intent = q.Intent
	out.Sources = []rag.Source{}
	out.Tools = []string{}
	out.Failures = []string{}
	s.loop(ctx, r, q)
	if out.Intent == "" {
		out.Intent = "unknown"
	}
	if out.Answer == "" && len(out.Failures) > 0 {
		out.Answer = "요청을 모두 처리하지 못했어요."
	}
	if len(out.Failures) > 0 {
		out.Answer = strings.TrimSpace(out.Answer + "\n\n" + strings.Join(out.Failures, "\n"))
	}
	logCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 3*time.Second)
	defer cancel()
	err := s.db.QueryRow(logCtx, `INSERT INTO agent_runs(intent, steps, failures, duration_ms)
		VALUES ($1,$2,$3,$4) RETURNING id::text`, out.Intent, r.steps, out.Failures, time.Since(start).Milliseconds()).Scan(&out.RunID)
	if err != nil {
		return Result{}, fmt.Errorf("record agent run: %w", err)
	}
	return *out, nil
}
