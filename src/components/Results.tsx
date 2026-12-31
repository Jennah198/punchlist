"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Finding, Shot, View } from "@/lib/types";
import { fixPrompt, GROUPS, SEVERITY, verdict } from "@/lib/words";
import { Copy } from "./Copy";
import { Sheet } from "./Sheet";

export type Result = { name: string; shots: Partial<Record<View, Shot>>; findings: Finding[]; passed: string[]; notes: string[]; fromPicture: boolean };

export function Results({ result, children }: { result: Result; children?: React.ReactNode }) {
  const { shots, name } = result;
  const [active, setActive] = useState<string | null>(null);
  const [view, setView] = useState<View>("desktop");
  const picture = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const numbered = result.findings.map((f, i) => ({ ...f, n: i + 1 }));
  const shot = shots[view] ?? shots.desktop!;
  const first = result.findings.filter((f) => f.severity === 3).length;

  function show(f: Finding) {
    setActive(f.id);
    if (f.spots.length && shots[f.view]) setView(f.view);
    if (picture.current && matchMedia("(max-width: 900px)").matches) picture.current.scrollIntoView({ block: "start" });
  }
  function pick(id: string) {
    setActive(id);
    list.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="results">
      <div className="results-head">
        <div>
          <h1>{result.fromPicture && result.findings.length === 0 ? "No colour or balance problems found" : verdict(result.findings)}</h1>
          <p className="soft">
            <span className="break">{name}</span>: {result.findings.length === 0 ? "nothing on the list" : `${result.findings.length} on the list${first ? `, ${first} to fix first` : ""}`}.
            {" "}These are signs and measurements, not proof of who made it.
          </p>
        </div>
        {numbered.length > 0 && <Copy text={fixPrompt(result.findings, name)} label="Copy the list as a prompt" className="btn main" />}
      </div>
      {result.notes.map((n) => <p key={n} className="note">{n}</p>)}
      <div className="results-body">
        <div className="picture" ref={picture}>
          {shots.phone && (
            <div className="demo-bar" role="group" aria-label="Screen size">
              <button type="button" aria-pressed={view === "desktop"} onClick={() => setView("desktop")}>Desktop</button>
              <button type="button" aria-pressed={view === "phone"} onClick={() => setView("phone")}>Phone</button>
            </div>
          )}
          <div className={view === "phone" ? "frame phone" : "frame"}>
            <Sheet shot={shot} findings={numbered.filter((f) => f.view === view)} active={active} onPick={pick} name={name} />
          </div>
          {shot.cut && <p className="soft small-text">The page goes on below this. The checks covered all of it.</p>}
        </div>
        <div className="side">
          {children}
          <ol className="list" ref={list}>
            {numbered.map((f) => (
              <li key={f.id} data-id={f.id} data-on={active === f.id}>
                <span className="tape num" aria-hidden>{f.n}</span>
                <div>
                  <h2>{f.title}</h2>
                  <p className="meta"><b data-s={f.severity}>{SEVERITY[f.severity]}</b> {GROUPS[f.group]}</p>
                  <p>{f.saw}</p>
                  <p><b>Change:</b> {f.fix}</p>
                  <p className="row-links">
                    {f.spots.length > 0 && <button type="button" className="link" onClick={() => show(f)}>Show me where</button>}
                    {f.lesson && <Link href={`/learn/${f.lesson}`}>Why it matters</Link>}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          {result.passed.length > 0 && (
            <details className="passed">
              <summary>{result.passed.length} checks found nothing wrong</summary>
              <ul>{result.passed.map((p) => <li key={p}>{p}</li>)}</ul>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
