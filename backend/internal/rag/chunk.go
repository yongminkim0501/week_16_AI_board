package rag

type Chunk struct {
	PostID    string
	Index     int
	Text      string
	Embedding []float32
}

func ChunkBody(postID, body string) []Chunk {
	sections := splitMarkdown(body)
	chunks := make([]Chunk, len(sections))

	for i, section := range sections {
		chunks[i] = Chunk{
			PostID: postID,
			Index:  i,
			Text:   section,
		}
	}
	return chunks
}
