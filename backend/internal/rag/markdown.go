package rag

import (
	"strings"

	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/ast"
	"github.com/yuin/goldmark/text"
)

func splitMarkdown(body string) []string {
	if strings.TrimSpace(body) == "" {
		return nil
	}

	root := goldmark.DefaultParser().Parse(
		text.NewReader([]byte(body)),
	)

	var sections []string
	start := 0
	seenHeading := false

	for node := root.FirstChild(); node != nil; node = node.NextSibling() {
		h, ok := node.(*ast.Heading)

		if !ok || h.Level != 2 {
			continue
		}

		if seenHeading {
			sections = append(sections, body[start:h.Pos()])
			start = h.Pos()
		}

		seenHeading = true
	}
	return append(sections, body[start:])
}
