package embedding

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

const (
	Model      = "text-embedding-3-small"
	Dimensions = 1536
)

type Client struct {
	apiKey     string
	httpClient *http.Client
}

func NewClient(apikey string) (*Client, error) {
	apikey = strings.TrimSpace(apikey)

	if apikey == "" {
		return nil, errors.New("OPENAI_API_KEY is required")
	}

	return &Client{
		apiKey: apikey,
		httpClient: &http.Client{
			Timeout: 30 * time.Second,
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
	}, nil
}

func (c *Client) EmbedOne(ctx context.Context, input string) ([]float32, error) {
	vectors, err := c.Embed(ctx, []string{input})
	if err != nil {
		return nil, err
	}
	return vectors[0], nil
}

func (c *Client) Embed(ctx context.Context, inputs []string) ([][]float32, error) {
	if len(inputs) == 0 || len(inputs) > 2048 {
		return nil, errors.New("expected 1 to 2048 embedding inputs")
	}

	for i, input := range inputs {
		if strings.TrimSpace(input) == "" {
			return nil, fmt.Errorf("empty embedding input at index %d", i)
		}
	}

	body, err := json.Marshal(map[string]any{
		"model":           Model,
		"input":           inputs,
		"encoding_format": "float",
	})
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.openai.com/v1/embeddings", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+c.apiKey)

	res, err := c.httpClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("request OpenAI embeddings: %w", err)
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("OpenAI embeddings: HTTP %d %s", res.StatusCode, http.StatusText(res.StatusCode))
	}

	return decodeVectors(res.Body, len(inputs))
}

func decodeVectors(body io.Reader, count int) ([][]float32, error) {
	var response struct {
		Data []struct {
			Index     *int      `json:"index"`
			Embedding []float32 `json:"embedding"`
		} `json:"data"`
	}
	reader := io.LimitReader(body, int64(count)*64*1024)
	if err := json.NewDecoder(reader).Decode(&response); err != nil {
		return nil, fmt.Errorf("decode OpenAI embeddings: %w", err)
	}
	if len(response.Data) != count {
		return nil, fmt.Errorf("expected %d embeddings, got %d", count, len(response.Data))
	}

	vectors := make([][]float32, count)
	for _, item := range response.Data {
		if item.Index == nil || *item.Index < 0 || *item.Index >= count {
			return nil, errors.New("invalid embedding index")
		}
		i := *item.Index
		if vectors[i] != nil {
			return nil, fmt.Errorf("duplicate embedding index %d", i)
		}
		if len(item.Embedding) != Dimensions {
			return nil, fmt.Errorf("embedding %d: expected %d dimensions, got %d", i, Dimensions, len(item.Embedding))
		}
		vectors[i] = item.Embedding
	}
	return vectors, nil
}
