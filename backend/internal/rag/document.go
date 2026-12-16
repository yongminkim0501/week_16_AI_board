package rag

import (
	"strings"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

type Document struct {
	PostID string
	Title  string
	Text   string
	Chunks []Chunk
}

func FromPost(p post.Post) Document {
	header := "[제목] " + p.Title + "\n[태그] " + strings.Join(p.Tags, ", ")
	lines := []string{header, "[본문] " + p.Body}
	chunks := ChunkBody(p.ID, p.Body)
	chunks = appendChunks(chunks, p.ID, "metadata", header)
	for _, comment := range p.Comments {
		line := "[댓글] " + comment.Body
		lines = append(lines, line)
		chunks = appendChunks(chunks, p.ID, "comment", line)
	}
	return Document{
		PostID: p.ID,
		Title:  p.Title,
		Text:   strings.Join(lines, "\n"),
		Chunks: chunks,
	}
}
