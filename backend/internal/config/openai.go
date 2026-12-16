package config

import (
	"errors"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

type OpenAI struct {
	Key   string
	Model string
}

func LoadOpenAI() (OpenAI, error) {
	env, err := godotenv.Read(".env.local")
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return OpenAI{}, errors.New("failed to read .env.local")
	}
	get := func(name string) string {
		if v := strings.TrimSpace(os.Getenv(name)); v != "" {
			return v
		}
		return strings.TrimSpace(env[name])
	}
	cfg := OpenAI{Key: get("OPENAI_API_KEY"), Model: get("OPENAI_MODEL")}
	if cfg.Key == "" {
		return OpenAI{}, errors.New("OPENAI_API_KEY is required")
	}
	if cfg.Model == "" {
		cfg.Model = "gpt-5.4-mini"
	}
	return cfg, nil
}
