API_PORT ?= 8081
WEB_PORT ?= 3001
DATABASE_URL ?= postgresql://127.0.0.1:5432/week16_ai_board?sslmode=disable

.PHONY: dev setup embed api web check-ai

dev:
	$(MAKE) -j2 api web

setup embed api: export DATABASE_URL := $(DATABASE_URL)

setup:
	go -C backend run ./cmd/setup

embed:
	go -C backend run ./cmd/embed

api:
	API_HOST=127.0.0.1 PORT=$(API_PORT) go -C backend run ./cmd/api

web:
	API_ORIGIN=http://127.0.0.1:$(API_PORT) npm --prefix frontend run dev -- --hostname 127.0.0.1 --port $(WEB_PORT)

check-ai:
	API_ORIGIN=http://127.0.0.1:$(API_PORT) node scripts/check-ai.mjs
