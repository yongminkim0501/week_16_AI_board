package agent

import (
	"context"
	"maps"
	"slices"
)

type Planner interface {
	Structured(context.Context, string, string, map[string]any, any) error
}

func (r *run) ready() bool {
	switch r.result.Intent {
	case "qa":
		return r.attempted["rag_ask"]
	case "writing":
		return r.attempted["suggest_tags"]
	case "summary":
		return r.attempted["summarize_thread"] || (r.targetID == "" && r.attempted["search_posts"] && len(r.sources) != 1)
	case "duplicate":
		return r.attempted["rag_search"] && r.attempted["suggest_tags"] && (len(r.matches) == 0 || r.triedCandidate())
	}
	return false
}

func (r *run) actions() []string {
	actions := []string{}
	if r.ready() {
		actions = append(actions, "finish")
	}
	options := []string{"rag_search", "rag_ask", "suggest_tags", "search_posts", "get_post", "summarize_thread"}
	switch r.result.Intent {
	case "duplicate":
		options = []string{"rag_search", "suggest_tags"}
		if len(r.unread()) > 0 {
			options = append(options, "get_post")
		}
	case "writing":
		options = []string{"suggest_tags", "search_posts"}
	case "qa":
		options = []string{"rag_ask", "search_posts", "get_post"}
	case "summary":
		options = []string{"search_posts", "get_post", "summarize_thread"}
		if r.targetID != "" {
			options = []string{"summarize_thread"}
		}
	}
	for _, name := range options {
		if !r.attempted[name] || (name == "get_post" && len(r.unread()) > 0) {
			actions = append(actions, name)
		}
	}
	return actions
}

func (r *run) unread() []string {
	var ids []string
	for id := range r.sources {
		if _, tried := r.fetched[id]; !tried && (r.result.Intent != "duplicate" || r.matches[id]) {
			ids = append(ids, id)
		}
	}
	slices.Sort(ids)
	return ids
}

func decisionSchema(actions []string, intent string, unread []string) map[string]any {
	intents := []string{"qa", "summary", "writing", "duplicate"}
	if intent != "" {
		intents = []string{intent}
	}
	text := map[string]string{"type": "string"}
	fields := map[string]any{
		"intent":  map[string]any{"type": "string", "enum": intents},
		"action":  map[string]any{"type": "string", "enum": actions},
		"post_id": text, "query": text, "tag": text, "days": map[string]string{"type": "integer"},
	}
	if intent == "duplicate" && len(unread) > 0 {
		fields["post_id"] = map[string]any{"type": "string", "enum": append([]string{""}, unread...)}
	}
	if slices.Contains(actions, "finish") {
		fields["source_ids"] = map[string]any{"type": "array", "items": text}
		if intent == "duplicate" || intent == "writing" {
			fields["title"] = text
			fields["answer"] = text
		}
		if intent == "duplicate" {
			fields["duplicate"] = text
			fields["suggestion"] = text
		}
	}
	return map[string]any{
		"type": "object", "properties": fields,
		"required": slices.Sorted(maps.Keys(fields)), "additionalProperties": false,
	}
}
