package boardmcp

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

type Client struct {
	session *mcp.ClientSession
	server  *mcp.ServerSession
}

func New(ctx context.Context, posts PostStore, model Model) (*Client, error) {
	s := newServer(posts, model)
	c := mcp.NewClient(&mcp.Implementation{Name: "board-agent", Version: "1.0.0"}, nil)
	clientTransport, serverTransport := mcp.NewInMemoryTransports()
	server, err := s.Connect(ctx, serverTransport, nil)
	if err != nil {
		return nil, err
	}
	session, err := c.Connect(ctx, clientTransport, nil)
	if err != nil {
		server.Close()
		return nil, err
	}
	return &Client{session: session, server: server}, nil
}

func (c *Client) Close() error {
	return errors.Join(c.session.Close(), c.server.Close())
}

func (c *Client) GetPost(ctx context.Context, id string) (post.Post, error) {
	var item post.Post
	err := c.call(ctx, "get_post", postInput{PostID: id}, &item)
	return item, err
}

func (c *Client) SearchPosts(ctx context.Context, query, tag string, days int) ([]post.Post, error) {
	var result searchResult
	err := c.call(ctx, "search_posts", searchInput{Query: query, Tag: tag, Days: days}, &result)
	return result.Posts, err
}

func (c *Client) SuggestTags(ctx context.Context, title, body string) ([]string, error) {
	var result tagResult
	err := c.call(ctx, "suggest_tags", draftInput{Title: title, Body: body}, &result)
	return result.Tags, err
}

func (c *Client) SummarizeThread(ctx context.Context, id string) (string, error) {
	var result summaryResult
	err := c.call(ctx, "summarize_thread", postInput{PostID: id}, &result)
	return result.Summary, err
}

func (c *Client) call(ctx context.Context, name string, input, output any) (err error) {
	start := time.Now()
	defer func() {
		slog.InfoContext(ctx, "MCP tools/call", "tool", name, "success", err == nil, "elapsed_ms", time.Since(start).Milliseconds())
	}()

	result, err := c.session.CallTool(ctx, &mcp.CallToolParams{Name: name, Arguments: input})
	if err != nil {
		if ctx.Err() != nil {
			return ctx.Err()
		}
		return errors.New("MCP 도구를 호출하지 못했어요.")
	}
	if result.IsError {
		return toolError(result.Content)
	}

	data, err := json.Marshal(result.StructuredContent)
	if err != nil || result.StructuredContent == nil || json.Unmarshal(data, output) != nil {
		return errors.New("MCP 도구 응답 형식이 잘못됐어요.")
	}
	return nil
}

func toolError(content []mcp.Content) error {
	for _, part := range content {
		msg, ok := part.(*mcp.TextContent)
		if !ok {
			continue
		}
		for _, cause := range []error{post.ErrNotFound, errInput, errStorage, errModel} {
			if msg.Text == cause.Error() {
				return cause
			}
		}
	}
	return errors.New("MCP 도구 실행에 실패했어요.")
}
