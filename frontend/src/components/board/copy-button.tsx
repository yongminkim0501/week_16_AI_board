import { useEffect, useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";

export function CopyButton({ code }: { code?: string }) {
  const [status, setStatus] = useState("");
  const Icon =
    status === "복사 완료" ? Check : code === undefined ? Link2 : Copy;

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(""), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      const text = code ?? window.location.href.split("#")[0];
      await navigator.clipboard.writeText(text);
      setStatus("복사 완료");
    } catch {
      setStatus("복사 실패");
    }
  }

  return (
    <button
      type="button"
      className="copy-button"
      onClick={copy}
      aria-live="polite"
    >
      <Icon size={15} aria-hidden />
      {status || (code === undefined ? "링크 복사" : "코드 복사")}
    </button>
  );
}
