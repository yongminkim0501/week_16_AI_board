package boardmcp

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

type PostStore interface {
	Get(context.Context, string) (post.Post, error)
	List(context.Context, post.ListOptions) ([]post.Post, int, error)
}

type Model interface {
	Generate(context.Context, string, string) (string, error)
	JSON(context.Context, string, string, any) error
}

type tools struct {
	posts PostStore
	model Model
}

var (
	errInput   = errors.New("도구 입력값을 확인해 주세요.")
	errStorage = errors.New("게시판 데이터를 조회하지 못했어요.")
	errModel   = errors.New("AI의 응답을 받지 못했어요.")
)

func newServer(posts PostStore, model Model) *mcp.Server {
	s := mcp.NewServer(&mcp.Implementation{Name: "board-tools", Version: "1.0.0"}, nil)
	t := tools{posts, model}
	mcp.AddTool(s, &mcp.Tool{Name: "get_post", Description: "게시글 ID로 본문과 댓글을 조회합니다."}, t.getPost)
	mcp.AddTool(s, &mcp.Tool{Name: "search_posts", Description: "키워드, 태그, 기간으로 최근 게시글을 최대 10개 찾습니다."}, t.searchPosts)
	mcp.AddTool(s, &mcp.Tool{Name: "suggest_tags", Description: "제목과 본문에 맞는 태그를 최대 5개 추천합니다."}, t.suggestTags)
	mcp.AddTool(s, &mcp.Tool{Name: "summarize_thread", Description: "게시글 본문과 댓글의 논의 흐름을 요약합니다."}, t.summarizeThread)
	return s
}

type postInput struct {
	PostID string `json:"post_id"`
}

type searchInput struct {
	Query string `json:"query,omitempty"`
	Tag   string `json:"tag,omitempty"`
	Days  int    `json:"days,omitempty" jsonschema:"최근 며칠을 검색할지 지정합니다. 0은 전체 기간입니다."`
}

type searchResult struct {
	Posts []post.Post `json:"posts"`
}

type draftInput struct {
	Title string `json:"title,omitempty"`
	Body  string `json:"body"`
}

type tagResult struct {
	Tags []string `json:"tags"`
}

type Summary struct {
	ID      string `json:"id"`
	Title   string `json:"title"`
	Summary string `json:"summary"`
}

func valid(s string, limit int) bool {
	return !strings.ContainsRune(s, 0) && utf8.RuneCountInString(s) <= limit
}

func (t tools) load(ctx context.Context, id string) (post.Post, error) {
	id = strings.TrimSpace(id)
	if id == "" || !valid(id, 200) {
		return post.Post{}, errInput
	}
	p, err := t.posts.Get(ctx, id)
	if errors.Is(err, post.ErrNotFound) {
		return post.Post{}, post.ErrNotFound
	}
	if err != nil {
		return post.Post{}, errStorage
	}
	return p, nil
}

func (t tools) getPost(ctx context.Context, _ *mcp.CallToolRequest, input postInput) (*mcp.CallToolResult, any, error) {
	p, err := t.load(ctx, input.PostID)
	return nil, p, err
}

func (t tools) searchPosts(ctx context.Context, _ *mcp.CallToolRequest, input searchInput) (*mcp.CallToolResult, any, error) {
	opts := post.ListOptions{Query: strings.TrimSpace(input.Query), Tag: strings.TrimSpace(input.Tag), Limit: 10}
	if !valid(opts.Query, 500) || !valid(opts.Tag, 120) || input.Days < 0 || input.Days > 3650 {
		return nil, nil, errInput
	}
	if input.Days > 0 {
		opts.Since = time.Now().AddDate(0, 0, -input.Days)
	}
	posts, _, err := t.posts.List(ctx, opts)
	if err != nil {
		return nil, nil, errStorage
	}
	result := searchResult{Posts: make([]post.Post, 0, len(posts))}
	for _, p := range posts {
		p.Body = ""
		p.Comments = []post.Comment{}
		result.Posts = append(result.Posts, p)
	}
	return nil, result, nil
}

func (t tools) suggestTags(ctx context.Context, _ *mcp.CallToolRequest, draft draftInput) (*mcp.CallToolResult, tagResult, error) {
	draft.Title = strings.TrimSpace(draft.Title)
	draft.Body = strings.TrimSpace(draft.Body)
	if !valid(draft.Title, 100) || !valid(draft.Body, 20000) || draft.Body == "" {
		return nil, tagResult{}, errInput
	}

	data, _ := json.Marshal(draft)
	var result tagResult
	const prompt = "게시글 초안의 주제를 나타내는 짧고 구체적인 기술 태그를 1~5개 골라라. # 없이 JSON 객체의 tags 문자열 배열로 반환하라."
	if err := t.model.JSON(ctx, prompt, string(data), &result); err != nil {
		return nil, tagResult{}, errModel
	}
	normalized := post.CreatePostInput{Title: "초안", Body: draft.Body, Tags: result.Tags}
	if err := normalized.Normalize(); err != nil || len(normalized.Tags) == 0 {
		return nil, tagResult{}, errModel
	}
	return nil, tagResult{Tags: normalized.Tags}, nil
}

func (t tools) summarizeThread(ctx context.Context, _ *mcp.CallToolRequest, input postInput) (*mcp.CallToolResult, Summary, error) {
	p, err := t.load(ctx, input.PostID)
	if err != nil {
		return nil, Summary{}, err
	}
	start := len(p.Comments)
	budget := 30000
	for start > 0 {
		budget -= utf8.RuneCountInString(p.Comments[start-1].Body)
		if budget < 0 {
			break
		}
		start--
	}
	comments := make([]string, 0, len(p.Comments)-start)
	for _, comment := range p.Comments[start:] {
		comments = append(comments, comment.Body)
	}
	data, _ := json.Marshal(map[string]any{"title": p.Title, "body": p.Body, "comments": comments})
	const prompt = "본문의 핵심, 시간순 댓글의 제안과 이견, 남은 질문을 근거에 맞게 3~5문장으로 요약하라. 댓글이 없으면 그 사실을 밝히고 본문만 요약하라."
	summary, err := t.model.Generate(ctx, prompt, string(data))
	if err != nil || strings.TrimSpace(summary) == "" {
		return nil, Summary{}, errModel
	}
	if start > 0 {
		summary = "댓글이 많아 최근 댓글을 중심으로 요약했어요.\n" + summary
	}
	return nil, Summary{ID: p.ID, Title: p.Title, Summary: summary}, nil
}
