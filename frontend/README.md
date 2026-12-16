# AI Board 프론트엔드

Next.js App Router · TypeScript · Tailwind CSS · shadcn/ui 기반의 한국어 게시판입니다. 게시글과 댓글은 Go API를 통해 PostgreSQL에 저장합니다. AI 도우미에서 게시판을 검색하고, 글쓰기 화면에서 초안을 점검하며, 게시글 상세 화면에서 본문과 댓글을 요약할 수 있습니다.

## 실행

Node.js 24를 사용합니다. [루트 실행 안내](../README.md)에 따라 DB와 Go API를 준비한 뒤 저장소 루트에서 `make dev`를 실행하면 [게시판](http://127.0.0.1:3001)이 열립니다. AI 기능은 백엔드의 `OPENAI_API_KEY`를 사용합니다. 첫 RAG 검색 전에 `make embed`로 임베딩을 준비하세요. 임베딩과 AI 요청에는 API 사용료가 발생할 수 있습니다.

`next.config.ts`는 `/api/posts`와 하위 경로, `/api/rag/ask`, `/api/agent/run` 요청을 Go API로 전달합니다. `make web`은 `API_ORIGIN`을 `http://127.0.0.1:8081`로 지정합니다. `frontend`에서 환경 변수 없이 `npm run dev`를 실행하면 `http://127.0.0.1:8080`을 사용합니다.

아래 명령은 `frontend`에서 실행합니다. 프로덕션 빌드에도 사용할 API 주소를 지정합니다.

```bash
npm run validate:data
npm run lint
npm run typecheck
API_ORIGIN=http://127.0.0.1:8081 npm run build
npm start
```

## 화면과 동작

| 경로 | 주요 기능 |
| --- | --- |
| `/` | 게시글 목록, 제목·본문·작성자·태그 검색과 태그 필터 |
| `/posts/rag-chunk-size` | 마크다운 본문, 목차, 댓글, AI 요약 |
| `/posts/new` | 글 작성, 미리보기, AI 점검과 제안 적용, 저장 |
| `/assistant` | 에이전트 또는 RAG로 질문, 참고 글 열기, 답변 복사 |

게시글은 최신순으로 20개씩 표시하며 검색과 필터는 DB 전체에 적용합니다. 글을 저장하면 새 게시글의 상세 화면으로 이동합니다. 댓글은 저장이 완료되면 표시하고, 실패 시에는 입력 내용을 유지합니다. 작성자를 생략하면 익명으로 저장합니다. 태그는 쉼표로 구분하고 중복을 제외한 최대 5개까지 등록합니다.

게시글 본문은 마크다운 원문으로 저장합니다. 제목, 강조, 목록, 링크, 인용문, 표, 체크리스트와 코드 블록을 지원합니다. 코드 블록에 언어를 지정하면 지원하는 언어에 한해 구문을 강조합니다. 본문에 적은 HTML은 실행하지 않습니다. 댓글은 일반 텍스트로 표시합니다.

## AI 기능 확인

1. **AI 도우미**에서 “프로세스와 스레드의 메모리 차이를 설명한 글을 찾아줘”를 입력합니다. 기본 모드인 **에이전트**는 `POST /api/agent/run`을 호출합니다. 모델이 이전 결과를 보고 다음 행동을 고르고, Go 서버가 도구 호출을 최대 5회로 제한합니다. 실행한 도구와 참고한 게시글의 제목, ID를 답변에서 확인할 수 있습니다.
2. **게시글 검색 · RAG**를 선택하고 같은 질문을 보내면 `POST /api/rag/ask`를 통해 관련 게시글에 근거한 답변을 확인할 수 있습니다. 참고 글은 새 탭에서 열립니다. 근거가 부족하면 그 이유를 안내합니다.
3. **글쓰기**에서 본문을 입력하고 **AI로 점검**을 누릅니다. 중복 가능성과 새 글 또는 댓글 작성 제안을 확인한 뒤, 추천 제목과 태그를 각각 적용할 수 있습니다. 직접 제목, 본문, 태그를 수정하면 이전 점검 결과가 사라집니다. 실제 등록은 **저장**을 누를 때만 이루어집니다.
4. **게시글 상세**에서 **AI 요약 보기**를 누르면 현재 글과 댓글에 대한 요약을 요청합니다. 댓글을 등록한 후에는 새 요약을 요청할 수 있습니다.

## 주요 파일

| 경로 | 역할 |
| --- | --- |
| `src/app` | 레이아웃과 화면별 라우트 |
| `src/lib/board-api.ts`, `src/lib/ai-api.ts` | 게시판·AI API 호출과 데이터 형식 |
| `src/components/board/use-ai-request.ts` | 진행 상태, 취소, 응답과 오류 관리 |
| `src/components/board/ai-result.tsx` | 답변, 추천 제목·태그, 참고 글과 사용 도구 표시 |
| `src/components/board/markdown-body.tsx` | 상세 화면과 글쓰기 미리보기의 공통 렌더러 |
| `src/data/posts.json`, `scripts/validate-posts.mjs` | 초기 게시글 50개와 데이터 검증 |

## 프런트 데이터 계약

```ts
type Comment = {
  id?: string;
  author: string;
  body: string;
  created_at: string;
};

type Post = {
  id: string;
  title: string;
  body: string;
  author: string;
  tags: string[];
  comments: Comment[];
  created_at: string;
};
```

`src/types/post.ts`에서 게시글과 댓글 형식을 정의합니다. 목차는 `src/lib/post-markdown.ts`에서 마크다운 본문의 소제목을 추출해 구성합니다. 댓글 ID가 없으면 게시글 ID와 작성 시각, 배열 위치를 조합해 화면 키를 만듭니다.

`created_at`은 날짜와 시간을 포함한 ISO 형식입니다. 작성 시각은 PostgreSQL이 생성하며 API는 한국 시간(`+09:00`)으로 반환합니다. `2026-12-01T09:00:00`처럼 시간대가 없는 값은 **한국 표준시(KST, UTC+09:00)**로 해석합니다. 날짜 표시는 실행 환경과 관계없이 `Asia/Seoul`로 고정합니다.

`npm run validate:data`는 최소 30개, 필수/허용 필드, 중복 게시글 ID, 빈 문자열, 문자열 태그, ISO 시간의 실제 날짜 유효성, 댓글이 게시글 이후에 작성되었는지 검사합니다.

`AGENTS.md`는 설치된 Next.js가 개발 서버 실행 시 생성한 에이전트 안내 파일입니다.

## 화면 디자인과 21st.dev 컴포넌트

상단 내비게이션 아래에 본문을 배치합니다. 긴 글의 목차는 1120px 이상에서 본문 오른쪽에 고정하고, 더 좁은 화면에서는 본문 앞에서 펼칠 수 있습니다. 밝은 회색 배경, 흰 표면, 블루 강조색을 사용하며 장식과 중복 설명을 줄였습니다. Base UI `base-nova`, Inter, Lucide 기반은 유지했습니다.

21st.dev에서 확인한 실제 원본 기반 SearchInput, AnimatedBackground, AI PromptInput/PromptSuggestion/TypingLoader와 준비 상태의 TextShimmer를 사용합니다. MagicCard, AvatarCircles, ShimmerButton은 단순화하면서 제거했습니다. 원본 링크·저자·수정 내용·MIT 라이선스 전문은 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)에 기록했습니다.


## 생성 기준

`create-next-app@16.5.1`로 TypeScript, Tailwind CSS, ESLint, App Router, src 디렉터리 및 npm을 선택했습니다. ESLint는 현재 Next.js 플러그인의 peer dependency 범위에 맞춰 9.x를 사용합니다.

초기 구성에는 shadcn CLI 4.24.1의 `b4zijNPBQ` 프리셋을 적용했습니다. 이후 디자인 요청에 따라 색상은 블루·중립 회색, 기본 모서리는 16px로 변경했습니다. 기본 라이브러리는 CLI 기본값인 Base UI(`base-nova`)입니다. Nova 스타일, neutral 기본색, rose 테마·차트, Inter 글꼴, 제목 글꼴 상속, Lucide 아이콘, large 모서리, default 메뉴색, subtle 메뉴 강조 설정입니다.

기존 Next.js 프로젝트에 같은 프리셋을 초기화하는 명령:

```bash
npx shadcn@4.24.1 init --preset b4zijNPBQ --yes
```

참고: [Next.js 설치](https://nextjs.org/docs/app/getting-started/installation), [shadcn CLI](https://ui.shadcn.com/docs/cli).
