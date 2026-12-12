# Go 백엔드

게시판 API를 직접 작성하며 Go 문법과 서버 개발을 익히는 공간입니다.
현재는 Go 모듈과 기본 디렉토리만 준비했습니다. 아직 실행할 서버는 없습니다.

## 디렉토리 구조

```text
backend/
├── cmd/
│   └── api/          # API 서버 실행 진입점
├── internal/
│   ├── config/       # 환경설정 읽기와 검증
│   ├── httpapi/      # 라우팅과 공통 HTTP 미들웨어
│   ├── post/         # 게시글·댓글·태그 기능
│   └── database/     # 데이터베이스 연결 관리
├── migrations/      # SQL 스키마 변경 이력
├── go.mod           # 모듈 이름, Go 버전, 의존성
└── README.md
```

Go 서버 프로젝트에서 사용하는 관례를 바탕으로 나눈 구조입니다.
모든 Go 프로젝트가 반드시 따라야 하는 표준은 아닙니다.
빈 디렉토리의 `.gitkeep`은 Git에 폴더를 남기기 위한 파일이며 실행에 사용하지 않습니다.

## 각 디렉토리의 역할

- `cmd/api`: 앞으로 `main.go`를 만들 위치입니다. 설정을 읽고 필요한 구성 요소를 연결한 뒤 서버를 시작합니다.
- `internal/config`: 서버 포트, 데이터베이스 주소 등 환경설정을 읽고 확인합니다.
- `internal/httpapi`: URL과 핸들러를 연결하고 요청 로그 등 공통 미들웨어를 구성합니다.
- `internal/post`: 게시글·댓글·태그의 데이터 구조, HTTP 처리, 업무 규칙, 저장소 접근을 모읍니다.
- `internal/database`: 데이터베이스 연결을 열고 닫는 작업과 연결 풀 설정을 담당합니다.
- `migrations`: 테이블 생성·변경 SQL을 순서대로 관리합니다. 실제 SQL 파일은 데이터베이스를 연결할 때 만듭니다.

`internal`은 Go에서 특별한 의미를 갖습니다. 이 폴더의 패키지는 부모 디렉토리인
`backend` 아래 코드에서 가져다 쓸 수 있고, 그 범위 밖의 Go 코드에서는 가져다 쓸 수 없습니다.

## 모듈과 패키지

**모듈(module)**은 `go.mod`를 기준으로 버전과 의존성을 관리하는 단위입니다.
현재 모듈 이름은 `github.com/yongminkim0501/week_16_AI_board/backend`입니다.

**패키지(package)**는 같은 디렉토리에 모인 Go 소스 코드의 단위입니다.
예를 들어 `internal/post`의 파일들은 나중에 `package post`로 작성합니다.
실행 진입점인 `cmd/api/main.go`는 `package main`과 `func main()`으로 시작합니다.
현재 각 폴더에는 Go 소스가 없어 아직 구현된 패키지는 없습니다.

`go.mod`는 설치된 Go 1.26.0으로 `go mod init`을 실행해 생성했습니다.
자동으로 기록된 `go 1.25.0`은 이 모듈이 요구하는 최소 Go 버전입니다.
외부 의존성을 추가하지 않았으므로 `go.sum`은 아직 없습니다.

## 게시판 기능을 작성할 위치

게시판 기능은 `internal/post` 안에서 아래 역할로 나누어 작성할 예정입니다.
지금은 파일을 만들지 않고, 각 역할을 배울 때 하나씩 추가합니다.

| 파일 | 역할 |
| --- | --- |
| `model.go` | 게시글과 댓글 같은 데이터 구조 정의 |
| `handler.go` | HTTP 요청 읽기, 입력 검증, JSON 응답 작성 |
| `service.go` | 게시글 작성 등 업무 규칙 처리 |
| `repository.go` | 게시글 저장·조회 처리 |

요청은 `httpapi의 라우터 → post의 핸들러 → 서비스 → 저장소 → PostgreSQL` 순서로 흐릅니다.
이 파일들은 같은 `post` 패키지에 속하며, 역할마다 별도의 폴더를 만들지는 않습니다.
데이터 형식은 프론트엔드의 [게시글 규격](../frontend/src/types/post.ts)에 맞춥니다.

## 다음 학습 순서

1. `cmd/api/main.go`에서 표준 라이브러리 `net/http`로 서버를 실행하고 상태 확인 API를 만듭니다.
2. 메모리에 게시글을 보관하며 목록·상세·작성·댓글 API와 요청 흐름을 익힙니다.
3. PostgreSQL 연결과 마이그레이션을 추가하고 저장소를 데이터베이스로 바꿉니다.
4. 게시판 API를 프론트엔드와 연결한 뒤 Agent와 RAG 기능을 추가합니다.

현재 모듈 정보는 `backend`에서 `go list -m`으로 확인할 수 있습니다.
서버 실행과 테스트는 Go 소스를 작성한 다음 단계에서 진행합니다.

## 참고 문서

- [Go 서버 프로젝트 구조](https://go.dev/doc/modules/layout#server-project)
- [go mod init](https://go.dev/ref/mod#go-mod-init)
- [go.sum 파일](https://go.dev/ref/mod#go-sum-files)
