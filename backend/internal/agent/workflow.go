package agent

import (
	"context"
	"encoding/json"
	"errors"
	"strings"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
	"github.com/yongminkim0501/week_16_AI_board/backend/internal/rag"
)

type route struct {
	Intent  string `json:"intent"`
	Keyword string `json:"keyword"`
	PostID  string `json:"post_id"`
}

const routePrompt = `사용자 요청을 딱 한 가지로 분류한다. 글 중복 점검이나 올려도 되냐는 질문은 duplicate, 글의 제목·태그·초안 추천은 writing, 특정 게시글 또는 댓글의 요약 요청은 summary, 그 외 지식 질문과 게시글 찾기는 qa다.
{"intent":"qa|duplicate|writing|summary","keyword":"","post_id":""}
summary일 때만 게시글을 찾을 짧은 핵심 단어 하나를 keyword에 넣는다. post_id는 입력에 명시된 게시글 ID가 있을 때만 그대로 복사한다. 나머지는 빈 문자열로 둔다.`

func (s *Service) classify(ctx context.Context, r *run, q Request) route {
	if q.Intent != "" {
		r.steps = append(r.steps, step{Name: "explicit_intent", OK: true})
		return route{Intent: q.Intent, PostID: q.PostID}
	}
	var choice route
	ok := r.step("classify", func() error {
		if err := s.model.JSON(ctx, routePrompt, q.Question, &choice); err != nil {
			return err
		}
		if !knownIntent(choice.Intent) {
			return errors.New("unknown intent")
		}
		return nil
	})
	if !ok {
		return route{Intent: "qa"}
	}
	if !strings.Contains(q.Question, choice.PostID) || !valid(choice.PostID, 200) {
		choice.PostID = ""
	}
	if q.PostID != "" {
		choice.PostID = q.PostID
	}
	return choice
}

func (s *Service) summary(ctx context.Context, r *run, q Request, choice route) {
	out := &r.result
	id := choice.PostID
	if id == "" {
		query := strings.TrimSpace(choice.Keyword)
		if query == "" {
			query = clip(q.Question, 80)
		}
		var matches []post.Post
		if !r.call("search_posts", query, func() error {
			var err error
			matches, err = s.tools.SearchPosts(ctx, query, "", 0)
			return err
		}) {
			return
		}
		if len(matches) != 1 {
			for _, p := range matches {
				out.Sources = append(out.Sources, rag.Source{ID: p.ID, Title: p.Title})
			}
			if len(matches) == 0 {
				out.Answer = "요약할 글을 찾지 못했어요. 게시글 ID나 제목을 알려 주세요."
			} else {
				out.Answer = "여러 글이 검색됐어요. 원하는 글의 상세 화면에서 AI 요약을 누르거나 게시글 ID를 알려 주세요."
			}
			return
		}
		id = matches[0].ID
	}
	p, ok := s.detail(ctx, r, id)
	if !ok {
		return
	}
	out.Sources = []rag.Source{{ID: p.ID, Title: p.Title}}
	r.call("summarize_thread", id, func() error {
		var err error
		out.Answer, err = s.tools.SummarizeThread(ctx, id)
		return err
	})
}

func (s *Service) detail(ctx context.Context, r *run, id string) (post.Post, bool) {
	var p post.Post
	ok := r.call("get_post", id, func() error {
		var err error
		p, err = s.tools.GetPost(ctx, id)
		return err
	})
	return p, ok
}

type review struct {
	Title      string `json:"title"`
	Answer     string `json:"answer"`
	Duplicate  string `json:"duplicate"`
	Suggestion string `json:"suggestion"`
}

const writePrompt = `한국어 기술 게시판의 글쓰기 도우미다. 초안에 충실한 구체적 제목 한 개와 짧은 개선 의견을 준다. 제목은 100자 이내, 마크다운 없이 작성한다. JSON {"title":"추천 제목","answer":"2문장 이내의 작성 조언"}으로 답한다.`
const reviewPrompt = ` 관련 글과 새 초안이 해결하려는 문제가 같은지 비교한다. 단어만 같으면 중복으로 단정하지 않는다. JSON에 "duplicate":"높음/보통/낮음과 근거", "suggestion":"새 글 작성 또는 기존 글에 댓글 작성을 선택한 이유"를 추가한다. 관련 글이 없으면 중복을 단정하지 말고 근거가 부족하다고 밝힌다. 사용자 대신 저장하거나 도구를 사용했다고 말하지 않는다.`

func (s *Service) compose(ctx context.Context, r *run, q Request) {
	out := &r.result
	input := map[string]any{"draft": q}
	prompt := writePrompt
	if out.Intent == "duplicate" {
		prompt += reviewPrompt
		query := strings.TrimSpace(q.Title + "\n" + q.Question)
		var hits []rag.Hit
		ok := r.call("rag_search", query, func() error {
			var err error
			hits, err = s.search.Search(ctx, query)
			return err
		})
		if !ok {
			out.Duplicate = "검색 실패로 판단을 보류했어요."
			out.Suggestion = "다시 점검한 뒤 새 글이나 댓글을 선택해 주세요."
		} else if len(hits) == 0 {
			out.Duplicate = "중복을 판단할 관련 글이 부족해요."
			out.Suggestion = "현재 검색 결과에서는 새 글 작성을 권해요."
		} else {
			input["matches"] = hits
			seen := make(map[string]bool)
			for _, hit := range hits {
				if seen[hit.PostID] {
					continue
				}
				seen[hit.PostID] = true
				out.Sources = append(out.Sources, rag.Source{ID: hit.PostID, Title: hit.Title})
			}
			if p, ok := s.detail(ctx, r, hits[0].PostID); ok {
				comments := []string{}
				for _, c := range p.Comments[:min(len(p.Comments), 5)] {
					comments = append(comments, clip(c.Body, 500))
				}
				input["closest"] = map[string]any{"title": p.Title, "body": clip(p.Body, 4000), "comments": comments}
			}
		}
	}
	r.call("suggest_tags", q.Question, func() error {
		var err error
		out.Tags, err = s.tools.SuggestTags(ctx, q.Title, q.Question)
		return err
	})
	input["tags"] = out.Tags
	r.step("compose", func() error {
		data, err := json.Marshal(input)
		if err != nil {
			return err
		}
		var proposal review
		if err := s.model.JSON(ctx, prompt, string(data), &proposal); err != nil {
			return err
		}
		title := strings.Join(strings.Fields(proposal.Title), " ")
		if title == "" || !valid(title, 100) || strings.TrimSpace(proposal.Answer) == "" {
			return errors.New("invalid draft proposal")
		}
		out.Title = title
		out.Answer = strings.TrimSpace(proposal.Answer)
		if out.Intent == "duplicate" && out.Duplicate == "" {
			if strings.TrimSpace(proposal.Duplicate) == "" || strings.TrimSpace(proposal.Suggestion) == "" {
				return errors.New("missing review fields")
			}
			out.Duplicate = proposal.Duplicate
			out.Suggestion = proposal.Suggestion
		}
		return nil
	})
}

func clip(text string, limit int) string {
	runes := []rune(text)
	return string(runes[:min(len(runes), limit)])
}
