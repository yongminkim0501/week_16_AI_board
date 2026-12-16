package post

import (
	"encoding/json"
	"time"
)

type Post struct {
	ID        string    `json:"id"`
	Title     string    `json:"title"`
	Body      string    `json:"body"`
	Author    string    `json:"author"`
	Tags      []string  `json:"tags"`
	Comments  []Comment `json:"comments"`
	CreatedAt Timestamp `json:"created_at"`
}

type Comment struct {
	ID        string    `json:"id,omitempty"`
	Author    string    `json:"author"`
	Body      string    `json:"body"`
	CreatedAt Timestamp `json:"created_at"`
}

type ListOptions struct {
	Limit  int
	Offset int
	Query  string
	Tag    string
	Since  time.Time
}

type CreatePostInput struct {
	Title  string   `json:"title"`
	Body   string   `json:"body"`
	Author string   `json:"author"`
	Tags   []string `json:"tags"`
}

type CreateCommentInput struct {
	Body   string `json:"body"`
	Author string `json:"author"`
}

type Timestamp struct {
	time.Time
}

var kst = time.FixedZone("KST", 9*60*60)

func (t Timestamp) MarshalJSON() ([]byte, error) {
	return t.In(kst).MarshalJSON()
}

func (t *Timestamp) UnmarshalJSON(data []byte) error {
	var value string
	if err := json.Unmarshal(data, &value); err != nil {
		return err
	}

	parsed, err := time.Parse(time.RFC3339, value)
	if err != nil {
		parsed, err = time.ParseInLocation("2006-01-02T15:04:05", value, kst)
		if err != nil {
			return err
		}
	}
	t.Time = parsed
	return nil
}
