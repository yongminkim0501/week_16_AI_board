// Adapted from prompt-kit TypingLoader. Copyright (c) 2025 Julien Thibeaut. MIT.
// https://21st.dev/@ibelick/components/loader
// https://github.com/ibelick/prompt-kit/blob/main/components/prompt-kit/loader.tsx
// Scoped CSS supplies staggered animation and reduced-motion mode.
export function TypingLoader() {
  return (
    <span className="ai-typing-loader" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <span key={index} style={{ animationDelay: `${index * 250}ms` }} />
      ))}
    </span>
  );
}
