package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"mime"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/yongminkim0501/week_16_AI_board/backend/internal/post"
)

type postHandler struct {
	store   PostStore
	onWrite func(string)
}

func (h postHandler) list(w http.ResponseWriter, r *http.Request) {
	opts, ok := listOptions(r.URL.RawQuery)
	if !ok {
		writeError(w, http.StatusBadRequest, "검색 조건을 확인해 주세요. limit은 1~100, offset은 0 이상이어야 해요.")
		return
	}
	items, total, err := h.store.List(r.Context(), opts)
	if err != nil {
		storeError(w, r, err)
		return
	}
	w.Header().Set("X-Total-Count", strconv.Itoa(total))
	writeJSON(w, http.StatusOK, items)
}

func validParam(value string) bool {
	return utf8.ValidString(value) && !strings.ContainsRune(value, 0)
}

func listOptions(raw string) (post.ListOptions, bool) {
	var opts post.ListOptions
	q, err := url.ParseQuery(raw)
	if err != nil {
		return opts, false
	}
	for _, key := range []string{"limit", "offset", "q", "tag"} {
		if len(q[key]) > 1 || !validParam(q.Get(key)) {
			return opts, false
		}
	}
	opts.Query = strings.TrimSpace(q.Get("q"))
	opts.Tag = strings.TrimSpace(q.Get("tag"))
	opts.Limit = 50
	if q.Has("limit") {
		opts.Limit, err = strconv.Atoi(q.Get("limit"))
		if err != nil || opts.Limit < 1 || opts.Limit > 100 {
			return opts, false
		}
	}
	if q.Has("offset") {
		opts.Offset, err = strconv.Atoi(q.Get("offset"))
		if err != nil || opts.Offset < 0 {
			return opts, false
		}
	}
	return opts, true
}

func (h postHandler) detail(w http.ResponseWriter, r *http.Request) {
	item, err := h.store.Get(r.Context(), r.PathValue("id"))
	if err != nil {
		storeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func (h postHandler) create(w http.ResponseWriter, r *http.Request) {
	var input post.CreatePostInput
	if !readInput(w, r, &input) {
		return
	}
	item, err := h.store.Create(r.Context(), input)
	if err != nil {
		storeError(w, r, err)
		return
	}
	if h.onWrite != nil {
		h.onWrite(item.ID)
	}
	w.Header().Set("Location", "/api/posts/"+url.PathEscape(item.ID))
	writeJSON(w, http.StatusCreated, item)
}

func (h postHandler) comment(w http.ResponseWriter, r *http.Request) {
	var input post.CreateCommentInput
	if !readInput(w, r, &input) {
		return
	}
	comment, err := h.store.AddComment(r.Context(), r.PathValue("id"), input)
	if err != nil {
		storeError(w, r, err)
		return
	}
	if h.onWrite != nil {
		h.onWrite(r.PathValue("id"))
	}
	writeJSON(w, http.StatusCreated, comment)
}

func readInput(w http.ResponseWriter, r *http.Request, input interface{ Normalize() error }) bool {
	media, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || media != "application/json" {
		writeError(w, http.StatusUnsupportedMediaType, "application/json 형식으로 요청해 주세요.")
		return false
	}

	data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 256<<10))
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		writeError(w, http.StatusRequestEntityTooLarge, "요청 크기가 너무 커요.")
		return false
	}
	dec := json.NewDecoder(bytes.NewReader(data))
	dec.DisallowUnknownFields()
	if err != nil || !utf8.Valid(data) || dec.Decode(input) != nil || dec.Decode(new(any)) != io.EOF {
		writeError(w, http.StatusBadRequest, "요청 JSON과 입력 항목을 확인해 주세요.")
		return false
	}
	if err := input.Normalize(); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return false
	}
	return true
}

func storeError(w http.ResponseWriter, r *http.Request, err error) {
	switch {
	case errors.Is(err, post.ErrNotFound):
		writeError(w, http.StatusNotFound, "게시글을 찾을 수 없어요.")
	case errors.Is(r.Context().Err(), context.Canceled):
		return
	case errors.Is(r.Context().Err(), context.DeadlineExceeded):
		writeError(w, http.StatusServiceUnavailable, "처리가 지연되고 있어요. 잠시 후 다시 시도해 주세요.")
	default:
		slog.ErrorContext(r.Context(), "board request failed", "route", r.Pattern, "error", err)
		writeError(w, http.StatusInternalServerError, "게시판 요청을 처리하지 못했어요.")
	}
}
