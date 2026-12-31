"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { fromDataUrl, openPicture } from "@/lib/picture";
import type { Picture } from "@/lib/review";
import type { Finding, Report } from "@/lib/types";
import { DeepLook } from "./DeepLook";
import { Results, type Result } from "./Results";

type State =
  | { at: "start"; error?: string }
  | { at: "working"; url: string }
  | { at: "done"; id: number; result: Result; picture: Picture; pasted: number };

export function Checker({ initial }: { initial: string }) {
  const [state, setState] = useState<State>({ at: "start" });
  const [url, setUrl] = useState(initial);
  const [over, setOver] = useState(false);
  const running = useRef<AbortController | null>(null);
  const picked = useRef<string | null>(null);
  const count = useRef(0);

  const checkUrl = useCallback(async (address: string) => {
    running.current?.abort();
    const job = new AbortController();
    running.current = job;
    setState({ at: "working", url: address });
    try {
      const res = await fetch("/api/check", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: address }),
        signal: AbortSignal.any([job.signal, AbortSignal.timeout(100_000)]),
      });
      const body = (await res.json().catch(() => null)) as (Report & { error?: string }) | null;
      if (job.signal.aborted) return;
      if (!res.ok || !body?.shots?.desktop) throw new Error(body?.error ?? "The checker didn't answer. Try again in a minute.");
      const shot = body.shots.desktop;
      const picture = await fromDataUrl(shot.src, shot);
      if (job.signal.aborted) return;
      setState({ at: "done", id: ++count.current, picture, pasted: 0, result: { name: body.url.replace(/^https?:\/\//, "").replace(/\/$/, ""), shots: body.shots, findings: body.findings, passed: body.passed, notes: body.notes, fromPicture: false } });
    } catch (e) {
      if (job.signal.aborted) return;
      const text = e instanceof TypeError ? "Couldn't reach the checker. Look at your connection and try again."
        : e instanceof DOMException ? "The check took too long. Try again, or use a screenshot." : (e as Error).message;
      setState({ at: "start", error: text });
    }
  }, []);

  const checkFile = useCallback(async (file: File | undefined | null) => {
    if (!file) return;
    running.current?.abort();
    try {
      const { picture, src, findings, passed } = await openPicture(file);
      if (picked.current) URL.revokeObjectURL(picked.current);
      picked.current = src;
      setState({ at: "done", id: ++count.current, picture, pasted: 0, result: {
        name: file.name || "your screenshot", findings, passed, fromPicture: true,
        shots: { desktop: { src, width: picture.width, height: picture.height, cut: false } },
        notes: ["A picture has no code, fonts or links to measure, so only colour and balance were checked. For the rest, let an AI look at it below, or check the live address."],
      } });
    } catch (e) {
      setState({ at: "start", error: (e as Error).message });
    }
  }, []);

  // An address in the link starts right away, which is how the form on the front page gets here.
  useEffect(() => {
    if (!initial) return;
    const t = setTimeout(() => void checkUrl(initial), 0);
    return () => clearTimeout(t);
  }, [initial, checkUrl]);
  useEffect(() => () => { running.current?.abort(); if (picked.current) URL.revokeObjectURL(picked.current); }, []);
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) { e.preventDefault(); void checkFile(file); }
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [checkFile]);

  function addFindings(more: Finding[]) {
    setState((s) => {
      if (s.at !== "done") return s;
      const round = s.pasted + 1;
      const kept = s.result.findings.filter((f) => !f.id.startsWith("seen-"));
      const fresh = more.map((f, i) => ({ ...f, id: `seen-${round}-${i}` }));
      return { ...s, pasted: round, result: { ...s.result, notes: s.result.fromPicture ? [] : s.result.notes, findings: [...fresh, ...kept].sort((a, b) => b.severity - a.severity) } };
    });
  }

  if (state.at === "working") {
    return (
      <div className="wrap narrow working" aria-live="polite">
        <h1>Walking through the page</h1>
        <p><span className="break">{state.url}</span> is opening in a real browser, once at desktop size and once at phone size. This usually takes 10 to 30 seconds.</p>
        <div className="bar" aria-hidden><span /></div>
        <button type="button" className="btn" onClick={() => { running.current?.abort(); setState({ at: "start" }); }}>Stop</button>
      </div>
    );
  }
  if (state.at === "done") {
    return (
      <div className="wrap wide">
        <button type="button" className="link back" onClick={() => setState({ at: "start" })}>Check another</button>
        <Results key={state.id} result={state.result}>
          <DeepLook picture={state.picture} onFound={addFindings} open={state.result.fromPicture && state.pasted === 0} />
        </Results>
      </div>
    );
  }
  return (
    <div className="wrap narrow">
      <h1>Check a site</h1>
      <p className="lead">Use a link when the site is live. You get more from it than from a picture.</p>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <form className="ask" onSubmit={(e) => { e.preventDefault(); if (url.trim()) void checkUrl(url.trim()); }}>
        <label htmlFor="url">Web address</label>
        <div>
          <input id="url" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="yoursite.com" value={url} onChange={(e) => setUrl(e.target.value)} required maxLength={2000} />
          <button className="btn main">Check it</button>
        </div>
      </form>
      <label className="drop" data-over={over}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void checkFile(e.dataTransfer.files[0]); }}>
        <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={(e) => { void checkFile(e.target.files?.[0]); e.target.value = ""; }} />
        <b>Or choose a screenshot</b>
        <span>Drop it here or paste it. It stays in your browser.</span>
      </label>
      <p className="soft">We open the public page as any visitor would. We don&apos;t log in, fill in forms or try to break in, and we don&apos;t keep the result.</p>
    </div>
  );
}
