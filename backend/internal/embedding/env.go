package embedding

import "github.com/yongminkim0501/week_16_AI_board/backend/internal/config"

func NewClientFromEnv() (*Client, error) {
	cfg, err := config.LoadOpenAI()
	if err != nil {
		return nil, err
	}
	return NewClient(cfg.Key)
}
