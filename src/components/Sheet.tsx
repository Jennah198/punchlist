"use client";
import { useEffect, useRef } from "react";
import type { Finding, Shot } from "@/lib/types";

export type Numbered = Finding & { n: number };

/** The screenshot with a strip of tape on each marked spot. */
export function Sheet({ shot, findings, active, onPick, name }: { shot: Shot; findings: Numbered[]; active: string | null; onPick: (id: string) => void; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    const first = el?.querySelector<HTMLElement>("[data-on=true]");
    if (!el || !first) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: Math.max(0, first.offsetTop - el.clientHeight * 0.3), behavior: calm ? "auto" : "smooth" });
  }, [active, shot]);
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div className="sheet" ref={box} tabIndex={0} role="region" aria-label={`Screenshot of ${name} with marked spots`}>
      <div className="sheet-in" style={{ aspectRatio: `${shot.width} / ${shot.height}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a picture made on the spot, nothing to optimise */}
        <img src={shot.src} alt={`Screenshot of ${name}`} width={shot.width} height={shot.height} />
        {findings.flatMap((f) => f.spots.filter((s) => s.y < shot.height - 4 && s.x < shot.width - 2).map((s, k) => {
          const x = Math.max(0, s.x), y = Math.max(0, s.y);
          return (
            <div key={`${f.id}-${k}`} className="spot" data-on={active === f.id} data-top={y < shot.width * 0.04} style={{
              left: pct(x, shot.width), top: pct(y, shot.height),
              width: pct(Math.min(s.w, shot.width - x), shot.width), height: pct(Math.min(s.h, shot.height - y), shot.height),
            }}>
              {(k === 0 || active === f.id) && (
                <button type="button" className="tape tag" tabIndex={k === 0 ? 0 : -1} aria-label={`${f.n}. ${f.title}`} onClick={() => onPick(f.id)}>{f.n}</button>
              )}
            </div>
          );
        }))}
      </div>
    </div>
  );
}
