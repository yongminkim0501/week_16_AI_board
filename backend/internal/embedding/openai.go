package embedding

import (
	"errors"
	"net/http"
	"strings"
	"time"
)

type Client struct {
	apiKey string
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
	},
	nil
}

