"use client";
import { useState } from "react";
import { askClaude, askGemini, PASTE_PROMPT, readPasted, type Picture } from "@/lib/review";
import type { Finding } from "@/lib/types";
import { Copy } from "./Copy";

const WAYS = { chat: "Any AI chat", gemini: "Gemini key", claude: "Claude key" } as const;
type Way = keyof typeof WAYS;

/** Optional: have an AI model look at the picture, for the things measuring can't tell. */
export function DeepLook({ picture, onFound, open }: { picture: Picture; onFound: (f: Finding[]) => void; open: boolean }) {
  const [way, setWay] = useState<Way>("chat");
  const [key, setKey] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      onFound(way === "chat" ? readPasted(answer, picture) : await (way === "claude" ? askClaude : askGemini)(key.trim(), picture));
      setAnswer("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="deep" open={open}>
      <summary>Have an AI look at the picture too</summary>
      <p className="soft">Measuring finds the common signs. An AI can also judge the layout, the hierarchy and the words.</p>
      <div className="demo-bar" role="group" aria-label="Which AI">
        {(Object.keys(WAYS) as Way[]).map((w) => <button key={w} type="button" aria-pressed={way === w} onClick={() => { setWay(w); setError(""); }}>{WAYS[w]}</button>)}
      </div>
      <form onSubmit={run}>
        {way === "chat" ? (
          <>
            <p>No key needed. Copy this prompt, send it with your screenshot in any AI chat that reads pictures, and paste the answer here.</p>
            <Copy text={PASTE_PROMPT} label="Copy the prompt" />
            <label htmlFor="answer">The answer</label>
            <textarea id="answer" rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} required maxLength={60000} spellCheck={false} />
          </>
        ) : (
          <>
            <p>Your browser sends the picture straight to {way === "claude" ? "Anthropic" : "Google"} with your key, and you pay what they charge. The key isn&apos;t stored and never reaches our server. It is gone when you leave the page.</p>
            <label htmlFor="key">{way === "claude" ? "Anthropic" : "Gemini"} API key</label>
            <input id="key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} required maxLength={300} />
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Looking, up to a minute" : way === "chat" ? "Mark it on the picture" : "Look at the picture"}</button>
      </form>
    </details>
  );
}
