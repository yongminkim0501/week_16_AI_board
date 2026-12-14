# AI Board 프론트엔드

Next.js App Router · TypeScript · Tailwind CSS · shadcn/ui 기반의 한국어 게시판입니다. 게시글과 댓글은 Go API를 통해 PostgreSQL에 저장합니다. AI 도우미와 요약은 예시로 동작합니다.

## 실행

Node.js 24를 사용합니다. 저장소 루트에서 [로컬 실행 안내](../README.md)에 따라 DB와 Go API를 준비하고 `make dev`를 실행하면 [게시판](http://127.0.0.1:3001)이 열립니다.

`next.config.ts`의 rewrite가 브라우저의 `/api/posts` 요청을 Go API로 전달합니다. `make web`은 `API_ORIGIN`을 `http://127.0.0.1:8081`로 지정합니다. 환경 변수 없이 `frontend`에서 `npm run dev`를 직접 실행하면 기본 API 주소는 `http://127.0.0.1:8080`입니다.

아래 명령은 `frontend`에서 실행합니다. 프로덕션 빌드에도 사용할 API 주소를 지정합니다.

```bash
npm run validate:data
npm run lint
npm run typecheck
API_ORIGIN=http://127.0.0.1:8081 npm run build
npm start
```

## 구조

- `src/app`: 루트 레이아웃, 전역 스타일과 페이지 라우트
- `src/components/board`: 공통 헤더, 목록·상세·글쓰기·AI 화면별 컴포넌트
- `src/lib/board-api.ts`는 게시글 및 댓글 API 호출과 오류 처리를 담당합니다.
- `src/components/ui`: shadcn/ui 기본 컴포넌트
- `src/types/post.ts`: 게시글·댓글의 프런트 데이터 계약
- `src/data/posts.json`: 정글·알고리즘·운영체제·네트워크·회고 등 마크다운 예시 게시글 50개
- `src/lib/example-posts.ts`: AI 도우미에 보낼 글 제목, 태그, 발췌문을 서버에서 준비
- `src/lib/post-display.ts`: 날짜 표시와 시간대 처리
- `src/lib/post-markdown.ts`는 소제목과 발췌문을 추출합니다.
- `src/components/board/markdown-body.tsx`는 상세 화면과 글쓰기 미리보기의 공통 렌더러입니다.
- `scripts/validate-posts.mjs`: Node 내장 기능을 사용하는 데이터 검증
- `src/lib`: 공통 유틸리티 (`@/*`는 `src/*` 별칭)

## 화면과 동작

| 경로                    | 화면                                                 |
| ----------------------- | ---------------------------------------------------- |
| `/`                     | 게시글 목록, 제목·본문·작성자·태그 검색 및 태그 필터 |
| `/posts/rag-chunk-size` | 마크다운 상세, 목차, 댓글, 예시 AI 요약                 |
| `/posts/new`            | 글 작성, 마크다운 미리보기 및 저장     |
| `/assistant`            | 질문 입력, 예시 답변, 참고 게시글 링크               |

게시글은 최신순으로 20개씩 표시하며 검색과 필터는 DB 전체에 적용합니다. 글을 저장하면 새 게시글의 상세 화면으로 이동합니다. 댓글은 저장이 완료되면 표시하고, 실패 시에는 입력 내용을 유지합니다. 작성자를 생략하면 익명으로 저장합니다. 태그는 쉼표로 구분하고 중복을 제외한 최대 5개까지 등록합니다.

게시글 본문은 마크다운 원문으로 저장합니다. 제목, 강조, 목록, 링크, 인용문, 표, 체크리스트와 코드 블록을 지원합니다. 코드 블록에 언어를 지정하면 지원하는 언어에 한해 구문을 강조합니다. 본문에 적은 HTML은 실행하지 않습니다. 댓글은 일반 텍스트로 표시합니다.

AI 화면은 질문에 포함된 태그로 예시 게시글을 최대 3개 선택하고 본문 앞부분을 발췌하는 결정적 데모입니다. 일치하는 태그가 없으면 최신 예시 글을 표시하며 그 사실을 안내합니다. 임의의 질문을 실제로 해석하거나 외부 AI를 호출하지 않으며 새로 작성한 글은 참고하지 않습니다. 상세의 예시 요약 역시 본문 발췌이며 실제 AI 요약이 아님을 표시합니다.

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

예시 JSON은 `Post[]`로 직접 가져와 타입 검사합니다. `excerpt`, `summary`, `date` 같은 표시 전용 필드를 데이터에 저장하지 않습니다. 목차와 예시 요약은 `body`에서 계산합니다. 댓글 ID는 선택이며 ID가 없는 예시 댓글은 게시글 ID·작성 시간·배열 위치로 안정적인 화면 키를 만듭니다.

`created_at`은 날짜와 시간을 포함한 ISO 형식입니다. 작성 시각은 PostgreSQL이 생성하며 API는 한국 시간(`+09:00`)으로 반환합니다. 제공된 예시처럼 시간대가 없는 값(예: `2026-12-01T09:00:00`)은 **한국 표준시(KST, UTC+09:00)**로 해석합니다. 날짜 표시는 실행 환경과 관계없이 `Asia/Seoul`로 고정합니다.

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
