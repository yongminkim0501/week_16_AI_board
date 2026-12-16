package agent

import (
	"context"
	"fmt"
	"strings"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/rag"
)

const minDuplicateSimilarity = 0.36

func (s *Service) execute(ctx context.Context, r *run, q Request, d decision) observation {
	out := &r.result
	obs := observation{Action: d.Action}
	var key string
	var execute func() error
	switch d.Action {
	case "rag_ask":
		execute = func() error {
			answer, err := s.search.Ask(ctx, q.Question)
			if err == nil {
				obs.Output = answer
				if out.Intent == "qa" {
					out.Answer = answer.Answer
					out.Sources = answer.Sources
				}
			}
			return err
		}
	case "rag_search":
		execute = func() error {
			hits, err := s.search.Search(ctx, strings.TrimSpace(q.Title+"\n"+q.Question))
			if err != nil {
				return err
			}
			candidates := make([]rag.Hit, 0, len(hits))
			for _, h := range hits {
				if h.Score < minDuplicateSimilarity {
					continue
				}
				r.matches[h.PostID] = true
				r.sources[h.PostID] = h.Title
				h.Content = clip(h.Content, 650)
				candidates = append(candidates, h)
			}
			obs.Output = candidates
			return nil
		}
	case "search_posts":
		query, tag := strings.TrimSpace(d.Query), strings.TrimSpace(d.Tag)
		key = fmt.Sprintf("%q %q %d", query, tag, d.Days)
		execute = func() error {
			posts, err := s.tools.SearchPosts(ctx, query, tag, d.Days)
			if err != nil {
				return err
			}
			list := []rag.Source{}
			for _, p := range posts {
				r.sources[p.ID] = p.Title
				list = append(list, rag.Source{ID: p.ID, Title: p.Title})
			}
			obs.Output = list
			return nil
		}
	case "get_post", "summarize_thread":
		id := strings.TrimSpace(d.PostID)
		if id == "" || (q.Intent == "summary" && q.PostID != "") {
			id = q.PostID
		}
		if id == "" || !valid(id, 200) || (r.sources[id] == "" && q.PostID != id && !strings.Contains(q.Question, id)) {
			return r.reject("직접 지정하거나 검색에서 확인된 게시글 ID를 사용하세요.")
		}
		key = id
		execute = func() error {
			if d.Action == "summarize_thread" {
				summary, err := s.tools.SummarizeThread(ctx, id)
				if err == nil {
					obs.Output = summary
					if out.Intent == "summary" {
						out.Answer = summary.Summary
						out.Sources = []rag.Source{{ID: summary.ID, Title: summary.Title}}
					}
				}
				return err
			}
			p, err := s.tools.GetPost(ctx, id)
			r.fetched[id] = err == nil
			if err != nil {
				return err
			}
			comments := []string{}
			for _, c := range p.Comments[:min(len(p.Comments), 5)] {
				comments = append(comments, clip(c.Body, 400))
			}
			obs.Output = map[string]any{"id": p.ID, "title": p.Title, "body": clip(p.Body, 2500), "comments": comments}
			return nil
		}
	case "suggest_tags":
		execute = func() error {
			tags, err := s.tools.SuggestTags(ctx, q.Title, q.Question)
			if err == nil {
				obs.Output = tags
				if out.Intent == "duplicate" || out.Intent == "writing" {
					out.Tags = tags
				}
			}
			return err
		}
	default:
		return r.reject("지원하지 않는 도구입니다.")
	}
	if !r.call(d.Action, key, execute) {
		obs.Error = out.Failures[len(out.Failures)-1]
	}
	return obs
}

func (r *run) reject(reason string) observation {
	r.steps = append(r.steps, step{Name: "invalid_action"})
	return observation{Action: "invalid_action", Error: reason}
}

func clip(text string, limit int) string {
	runes := []rune(text)
	return string(runes[:min(len(runes), limit)])
}
