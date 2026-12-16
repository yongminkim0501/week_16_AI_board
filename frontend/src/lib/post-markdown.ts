import { toString } from "mdast-util-to-string";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

const parser = unified().use(remarkParse).use(remarkGfm);

export function sectionId(line: number) {
  return `section-${line}`;
}

export function postSections(body: string) {
  const { children } = parser.parse(body);
  return children.flatMap((node) => {
    if (node.type !== "heading" || node.depth > 2 || !node.position) return [];
    const title = toString(node, { includeHtml: false }).trim();
    return title ? [{ id: sectionId(node.position.start.line), title }] : [];
  });
}
