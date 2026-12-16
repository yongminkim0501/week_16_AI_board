import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Markdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import type { AIResponse } from "@/lib/ai-api";
import { Button } from "@/components/ui/button";
import "./ai-result.css";

type Draft = {
  title: string;
  tags: string;
  setTitle: (value: string) => void;
  setTags: (value: string) => void;
  saving: boolean;
};

export function AIResult({
  result,
  draft,
}: {
  result: AIResponse;
  draft?: Draft;
}) {
  const {
    answer,
    duplicate,
    suggestion,
    title,
    tags,
    sources,
    tools,
    failures,
  } = result;
  const tagList = tags?.join(", ");
  const failureText = failures?.join("\n");
  const message =
    failureText && answer.endsWith(failureText)
      ? answer.slice(0, -failureText.length).trimEnd()
      : answer;

  return (
    <div className="ai-result">
      <div className="ai-answer">
        <Markdown
          skipHtml
          remarkPlugins={[remarkBreaks]}
          disallowedElements={["img", "a"]}
          unwrapDisallowed
        >
          {message}
        </Markdown>
      </div>

      {(duplicate || suggestion || title || tagList) && (
        <dl className="ai-advice">
          {duplicate && (
            <div>
              <dt>중복 가능성</dt>
              <dd>{duplicate}</dd>
            </div>
          )}
          {suggestion && (
            <div>
              <dt>작성 제안</dt>
              <dd>{suggestion}</dd>
            </div>
          )}
          {title && (
            <div>
              <dt>추천 제목</dt>
              <dd>{title}</dd>
              {draft && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => draft.setTitle(title)}
                  disabled={draft.saving || draft.title === title}
                >
                  {draft.title === title ? "제목 적용됨" : "제목 적용"}
                </Button>
              )}
            </div>
          )}
          {tagList && (
            <div>
              <dt>추천 태그</dt>
              <dd>{tagList}</dd>
              {draft && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => draft.setTags(tagList)}
                  disabled={draft.saving || draft.tags === tagList}
                >
                  {draft.tags === tagList ? "태그 적용됨" : "태그 적용"}
                </Button>
              )}
            </div>
          )}
        </dl>
      )}

      {!!sources?.length && (
        <section className="ai-sources" aria-label="참고 게시글">
          <h3>참고 게시글</h3>
          {sources.map((post) => (
            <Link
              key={post.id}
              href={`/posts/${encodeURIComponent(post.id)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>
                {post.title}
                <small>ID · {post.id}</small>
              </span>
              <ArrowUpRight size={16} aria-label="새 탭에서 열기" />
            </Link>
          ))}
        </section>
      )}
      {!!tools?.length && (
        <div className="ai-tools">
          <span>사용한 도구</span>
          {tools.map((tool, index) => (
            <code key={`${tool}-${index}`}>{tool}</code>
          ))}
        </div>
      )}
      {!!failures?.length && (
        <ul className="form-error" role="alert">
          {[...new Set(failures)].map((failure) => (
            <li key={failure}>{failure}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
