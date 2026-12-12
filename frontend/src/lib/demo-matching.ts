/** Match demo tags without treating a short Latin tag as part of another word. */
export function matchesDemoTag(question: string, tag: string) {
  if (/^[a-z0-9+#.-]+$/i.test(tag)) {
    const escapedTag = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Korean particles may follow Latin tags, e.g. "RAG에서".
    return new RegExp(`(^|[^a-z0-9])${escapedTag}(?=$|[^a-z0-9])`, "i").test(
      question,
    );
  }
  return question.toLowerCase().includes(tag.toLowerCase());
}
