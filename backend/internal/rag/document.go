package rag

import (
	"strings"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

type Document struct {
	PostID string
	Title string
	Text string
	Chunks []Chunk
}

func FromPost(p post.Post) Document {
	lines := []string {
		"[제목]" + p.Title,
		"[태그]" + strings.Join(p.Tags, ", "),
		"[본문]" + p.Body,
	}


	for _, comment := range p.Comments {
		lines = append(lines, "[댓글] " + comment.Body)
	}

	return Document{
		PostID: p.ID,
		Title: p.Title,
		Text: strings.Join(lines, "\n"),
		Chunks: ChunkBody(p.ID, p.Body),
	}
}
