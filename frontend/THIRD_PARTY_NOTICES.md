# Third-party UI notices

21st.dev에서 실제 컴포넌트를 찾아 원저자의 공개 소스를 확인한 후 이 프로젝트에 맞게 수정했습니다. 아래 항목은 단순한 시각적 참고가 아니라 원본 소스에서 파생한 구현입니다. 상단 내비게이션과 단일 컬럼 화면은 이 프로젝트에서 구성했으며, shadcn Base UI 버튼을 함께 사용합니다. 원본에 포함된 MIT 라이선스 전문은 이 문서 하단에 보존합니다.

## 현재 사용 중인 컴포넌트

### AnimatedBackground

- 21st.dev: https://21st.dev/@ibelick/components/animated-background
- 원본: https://github.com/ibelick/motion-primitives/blob/120f64f6ca60348e251f929e9c81f11ccbe45eda/components/core/animated-background.tsx
- 적용: `src/components/ui/animated-background.tsx`
- 수정: 클릭 핸들러를 보존하는 제어형 선택 상태와 reduced-motion을 적용했습니다.

### TextShimmer

- 21st.dev: https://21st.dev/@ibelick/components/text-shimmer
- 원본: https://github.com/ibelick/motion-primitives/blob/120f64f6ca60348e251f929e9c81f11ccbe45eda/components/core/text-shimmer.tsx
- 적용: `src/components/ui/text-shimmer.tsx`
- 수정: AI 예시 답변의 짧은 준비 상태에서만 사용합니다. 안정적인 motion 요소와 reduced-motion 정적 표시를 적용했습니다.

### SearchInput

- 21st.dev: https://21st.dev/@originui/components/input/search-input-with-loader
- 원본: https://github.com/origin-space/originui/blob/main/apps/origin/registry/default/components/comp-27.tsx
- 적용: `src/components/ui/search-input.tsx`
- 수정: 가짜 로딩 지연과 마이크 버튼 대신 실제 로컬 검색 및 지우기 동작을 연결했습니다.

### PromptInput

- 21st.dev: https://21st.dev/@ibelick/components/prompt-input
- 원본: https://github.com/ibelick/prompt-kit/blob/5a9496635cc0e1bf7679fe2a9e35d9b36b99c08a/components/prompt-kit/prompt-input.tsx
- 적용: `src/components/ai/prompt-input.tsx`
- 수정: 로컬 예시 질문과 Korean IME 입력에 맞추어 적용했습니다.

### PromptSuggestion

- 21st.dev: https://21st.dev/@ibelick/components/prompt-suggestion
- 원본: https://github.com/ibelick/prompt-kit/blob/5a9496635cc0e1bf7679fe2a9e35d9b36b99c08a/components/prompt-kit/prompt-suggestion.tsx
- 적용: `src/components/ai/prompt-suggestion.tsx`
- 수정: 기존 shadcn Base UI 버튼으로 예시 질문 선택을 지원합니다.

### TypingLoader

- 21st.dev: https://21st.dev/@ibelick/components/loader
- 원본: https://github.com/ibelick/prompt-kit/blob/5a9496635cc0e1bf7679fe2a9e35d9b36b99c08a/components/prompt-kit/loader.tsx
- 적용: `src/components/ai/typing-loader.tsx`
- 수정: scoped CSS로 점의 애니메이션과 reduced-motion 대체 표시를 구성했습니다.

AnimatedBackground는 태그 선택을 표시하며 짧은 전환만 사용합니다. 동작 줄이기 설정에서는 전환을 생략합니다. 외부 사용자 사진, 추적 코드, 원본 데모의 빈 링크는 포함하지 않습니다.

## 단순화 과정에서 제거한 컴포넌트

MagicCard, AvatarCircles, ShimmerButton은 장식을 줄이기 위해 화면과 소스에서 제거했습니다. 과거 사용한 Magic UI 라이선스는 이력 보존을 위해 아래에 남깁니다.

## Motion Primitives — MIT License

```text
MIT License

Copyright (c) 2024 ibelick

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Magic UI — MIT License

```text
MIT License

Copyright (c) Magic UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## OriginUI / coss.com — MIT License

```text
MIT License

Copyright (c) 2025 coss.com
Originally Copyright (c) 2025 Origin UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Prompt Kit — MIT License

```text
MIT License

Copyright (c) 2025 Julien Thibeaut

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. app/page.tsx
```
