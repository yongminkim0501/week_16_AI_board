import { memo } from "react";
import Markdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { toString } from "mdast-util-to-string";
import { sectionId } from "@/lib/post-markdown";
import { CopyButton } from "./copy-button";
import "highlight.js/styles/github-dark.css";
import "./markdown.css";

const Heading: Components["h2"] = ({ node, children }) => (
  <h2 id={node?.position && sectionId(node.position.start.line)}>{children}</h2>
);

const components: Components = {
  h1: Heading,
  h2: Heading,
  pre({ node, children }) {
    const code = node?.children[0];
    const classes = code?.type === "element" ? code.properties.className : [];
    const language = Array.isArray(classes)
      ? classes.find((name) => String(name).startsWith("language-"))
      : undefined;
    return (
      <div className="code-block">
        <div className="code-toolbar">
          <span>{language ? String(language).slice(9) : "code"}</span>
          <CopyButton code={toString(code).replace(/\n$/, "")} />
        </div>
        <pre tabIndex={0}>{children}</pre>
      </div>
    );
  },
  table({ children }) {
    return (
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label="본문 표"
      >
        <table>{children}</table>
      </div>
    );
  },
  a({ href, children, title }) {
    if (!href) return <span>{children}</span>;
    return (
      <a
        href={href}
        title={title}
        rel="noopener noreferrer"
        target={/^(https?:)?\/\//i.test(href) ? "_blank" : undefined}
      >
        {children}
      </a>
    );
  },
};

export const MarkdownBody = memo(function MarkdownBody({
  body,
}: {
  body: string;
}) {
  return (
    <div className="markdown-body">
      <Markdown
        skipHtml
        components={components}
        remarkPlugins={[remarkGfm, remarkBreaks]}
        rehypePlugins={[rehypeHighlight]}
      >
        {body}
      </Markdown>
    </div>
  );
});
