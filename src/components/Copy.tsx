"use client";
import { useEffect, useState } from "react";

export function Copy({ text, label = "Copy", className = "btn small" }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"" | "done" | "failed">("");
  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => setState(""), 2500);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <button type="button" className={className} onClick={() => navigator.clipboard.writeText(text).then(() => setState("done"), () => setState("failed"))}>
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Select the text and copy it" : label}</span>
    </button>
  );
}
