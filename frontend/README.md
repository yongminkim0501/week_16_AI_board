# AI Board 프론트엔드

Next.js App Router · TypeScript · Tailwind CSS · shadcn/ui 기본 구성입니다. 게시판 기능, API 연동과 인증은 포함하지 않습니다.

## 실행

Node.js 24를 사용합니다 (`.nvmrc`).

```bash
cd frontend
nvm use # nvm 사용 시
npm ci
npm run dev
```

개발 서버: http://localhost:3000

```bash
npm run lint
npm run typecheck
npm run build
npm start
```

## 구조

- `src/app`: 루트 레이아웃, 전역 스타일과 기본 페이지
- `src/components/ui`: shadcn/ui 기본 컴포넌트
- `src/lib`: 공통 유틸리티 (`@/*`는 `src/*` 별칭)

## 생성 기준

`create-next-app@16.5.1`로 TypeScript, Tailwind CSS, ESLint, App Router, src 디렉터리 및 npm을 선택했습니다. ESLint는 현재 Next.js 플러그인의 peer dependency 범위에 맞춰 9.x를 사용합니다.

shadcn CLI 4.24.1의 `b4zijNPBQ` 프리셋을 적용했습니다. 기본 라이브러리는 CLI 기본값인 Base UI(`base-nova`)입니다. Nova 스타일, neutral 기본색, rose 테마·차트, Inter 글꼴, 제목 글꼴 상속, Lucide 아이콘, large 모서리, default 메뉴색, subtle 메뉴 강조 설정입니다.

기존 Next.js 프로젝트에 같은 프리셋을 초기화하는 명령:

```bash
npx shadcn@4.24.1 init --preset b4zijNPBQ --yes
```

참고: [Next.js 설치](https://nextjs.org/docs/app/getting-started/installation), [shadcn CLI](https://ui.shadcn.com/docs/cli).
