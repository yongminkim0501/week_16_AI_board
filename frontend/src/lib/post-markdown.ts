import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

const parser = unified().use(remarkParse).use(remarkGfm);

export function sectionId(line: number) {
  return `section-${line}`;
}

export function describePost(body: string, limit = 180) {
  const { children } = parser.parse(body);
  const sections = children.flatMap((node) => {
    if (node.type !== "heading" || node.depth > 2 || !node.position) return [];
    const title = toString(node, { includeHtml: false }).trim();
    return title ? [{ id: sectionId(node.position.start.line), title }] : [];
  });
  const paragraphs = children.filter((node) => node.type === "paragraph");
  const text = (paragraphs.length ? paragraphs : children)
    .map((node) => toString(node, { includeHtml: false }))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    sections,
    excerpt: text.length > limit ? `${text.slice(0, limit)}…` : text,
  };
}
