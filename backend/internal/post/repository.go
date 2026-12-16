package post

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrNotFound = errors.New("post not found")

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

const postColumns = `
	p.id, p.title, p.body, p.author, p.tags, p.created_at,
	COALESCE((
		SELECT jsonb_agg(to_jsonb(c) - 'post_id' ORDER BY c.created_at, c.id)
		FROM comments c
		WHERE c.post_id = p.id
	), '[]'::jsonb) AS comments`

func (r *Repository) List(ctx context.Context, opts ListOptions) ([]Post, int, error) {
	const query = `
		WITH matched AS NOT MATERIALIZED (
			SELECT * FROM posts
			WHERE ($1::text = '' OR strpos(lower(concat_ws(' ', title, body, author, array_to_string(tags, ' '))), lower($1)) > 0)
			  AND ($2::text = '' OR $2 = ANY(tags))
			  AND created_at >= $5
		), page AS (
			SELECT ` + postColumns + `
			FROM matched p
			ORDER BY p.created_at DESC, p.id DESC
			LIMIT $3 OFFSET $4
		)
		SELECT (SELECT count(*) FROM matched),
		       COALESCE(json_agg(page ORDER BY page.created_at DESC, page.id DESC), '[]'::json)
		FROM page`

	var posts []Post
	var total int
	err := r.db.QueryRow(ctx, query, opts.Query, opts.Tag, opts.Limit, opts.Offset, opts.Since).Scan(&total, &posts)
	if err != nil {
		return nil, 0, fmt.Errorf("list posts: %w", err)
	}
	return posts, total, nil
}

func (r *Repository) Get(ctx context.Context, id string) (Post, error) {
	const query = `SELECT ` + postColumns + ` FROM posts p WHERE p.id = $1`

	var p Post
	err := r.db.QueryRow(ctx, query, id).Scan(
		&p.ID, &p.Title, &p.Body, &p.Author, &p.Tags, &p.CreatedAt.Time, &p.Comments,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Post{}, ErrNotFound
	}
	if err != nil {
		return Post{}, fmt.Errorf("get post: %w", err)
	}
	return p, nil
}

func (r *Repository) Create(ctx context.Context, input CreatePostInput) (Post, error) {
	const query = `
		INSERT INTO posts (title, body, author, tags)
		VALUES ($1, $2, $3, COALESCE($4::text[], '{}'))
		RETURNING id, title, body, author, tags, created_at`

	p := Post{Comments: []Comment{}}
	err := r.db.QueryRow(ctx, query, input.Title, input.Body, input.Author, input.Tags).Scan(
		&p.ID, &p.Title, &p.Body, &p.Author, &p.Tags, &p.CreatedAt.Time,
	)
	if err != nil {
		return Post{}, fmt.Errorf("create post: %w", err)
	}
	return p, nil
}

func (r *Repository) AddComment(ctx context.Context, id string, input CreateCommentInput) (Comment, error) {
	const query = `
		INSERT INTO comments (post_id, body, author)
		SELECT id, $2, $3 FROM posts WHERE id = $1 FOR KEY SHARE
		RETURNING id::text, body, author, created_at`

	var c Comment
	err := r.db.QueryRow(ctx, query, id, input.Body, input.Author).Scan(
		&c.ID, &c.Body, &c.Author, &c.CreatedAt.Time,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return Comment{}, ErrNotFound
	}
	if err != nil {
		return Comment{}, fmt.Errorf("add comment: %w", err)
	}
	return c, nil
}

// LoadPosts는 초기 데이터로 사용할 게시글을 JSON 파일에서 읽는다.
func LoadPosts(path string) ([]Post, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read seed posts: %w", err)
	}

	var posts []Post
	if err := json.Unmarshal(data, &posts); err != nil {
		return nil, fmt.Errorf("decode seed posts %q: %w", path, err)
	}
	return posts, nil
}
