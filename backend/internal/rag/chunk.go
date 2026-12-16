package rag

import (
	"strings"
	"unicode/utf8"
)

const maxChunkBytes = 6000

type Chunk struct {
	PostID    string
	Index     int
	Kind      string
	Text      string
	Embedding []float32
}

func ChunkBody(postID, body string) []Chunk {
	var chunks []Chunk
	for _, section := range splitMarkdown(body) {
		chunks = appendChunks(chunks, postID, "body", section)
	}
	return chunks
}

func appendChunks(chunks []Chunk, postID, kind, text string) []Chunk {
	for len(text) > 0 {
		n := min(len(text), maxChunkBytes)
		if n < len(text) {
			for !utf8.RuneStart(text[n]) {
				n--
			}
			if line := strings.LastIndexByte(text[:n], '\n'); line >= n/2 {
				n = line + 1
			}
		}
		if strings.TrimSpace(text[:n]) != "" {
			chunks = append(chunks, Chunk{
				PostID: postID, Index: len(chunks), Kind: kind, Text: text[:n],
			})
		}
		text = text[n:]
	}
	return chunks
}
