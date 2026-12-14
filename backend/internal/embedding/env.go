package embedding

import (
	"errors"
	"os"
	"strings"

	"github.com/joho/godotenv"
)

func NewClientFromEnv() (*Client, error) {
	if key := os.Getenv("OPENAI_API_KEY"); strings.TrimSpace(key) != "" {
		return NewClient(key)
	}
	env, err := godotenv.Read(".env.local")
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return nil, errors.New("failed to read .env.local")
	}
	return NewClient(env["OPENAI_API_KEY"])
}
