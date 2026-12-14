import { useEffect, useState } from "react";
import { ChevronDown, List } from "lucide-react";

type Section = { id: string; title: string };

export function PostContents({ sections }: { sections: Section[] }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const targets = sections.map(({ id }) => document.getElementById(id));
    function update() {
      const current = targets.findLast(
        (target) => target && target.getBoundingClientRect().top <= 100,
      );
      setActive(current?.id ?? sections[0]?.id);
    }
    const anchor = window.location.hash.slice(1);
    if (anchor) document.getElementById(anchor)?.scrollIntoView();
    if (!targets.length) return;
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [sections]);

  if (!sections.length) return null;
  const links = (
    <ol>
      {sections.map(({ id, title }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={active === id ? "location" : undefined}
          >
            {title}
          </a>
        </li>
      ))}
    </ol>
  );
  return (
    <nav className="post-contents" aria-label="글 목차">
      <div className="side-contents">
        {/* <h2>
          <List size={17} aria-hidden />
          목차
        </h2> */}
        {links}
        {/* <div className="contents-footer">
          <a href="#comments">
            <MessageSquare size={15} aria-hidden />
            댓글 {comments}
          </a>
          <a href="#top">
            <ArrowUp size={15} aria-hidden />맨 위로
          </a>
        </div> */}
      </div>
      <details className="inline-contents">
        <summary>
          <List size={17} aria-hidden />
          목차
          <ChevronDown size={16} aria-hidden />
        </summary>
        {links}
      </details>
    </nav>
  );
}
