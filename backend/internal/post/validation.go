package post

import (
	"errors"
	"fmt"
	"strings"
	"unicode/utf8"
)

func (p *CreatePostInput) Normalize() error {
	p.Title = strings.TrimSpace(p.Title)
	if p.Title == "" || !validText(p.Title, 100) {
		return errors.New("제목은 1~100자로 입력해 주세요.")
	}
	if err := normalizeContent(&p.Body, &p.Author, 20000); err != nil {
		return err
	}

	tags := make([]string, 0, 5)
	seen := make(map[string]bool)
	for _, raw := range p.Tags {
		tag := strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(raw), "#"))
		if tag == "" || seen[tag] {
			continue
		}
		if !validText(tag, 120) || len(tags) >= 5 {
			return errors.New("태그는 각각 120자 이하로 최대 5개까지 입력해 주세요.")
		}
		seen[tag] = true
		tags = append(tags, tag)
	}
	p.Tags = tags
	return nil
}

func (c *CreateCommentInput) Normalize() error {
	return normalizeContent(&c.Body, &c.Author, 2000)
}

func normalizeContent(body, author *string, limit int) error {
	*body = strings.TrimSpace(*body)
	*author = strings.TrimSpace(*author)
	if *body == "" || !validText(*body, limit) {
		return fmt.Errorf("내용은 1~%d자로 입력해 주세요.", limit)
	}
	if *author == "" {
		*author = "익명"
	}
	if !validText(*author, 24) {
		return errors.New("작성자는 24자 이내로 입력해 주세요.")
	}
	return nil
}

func validText(s string, limit int) bool {
	return !strings.ContainsRune(s, 0) && utf8.RuneCountInString(s) <= limit
}
