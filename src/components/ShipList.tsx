"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Copy } from "./Copy";

type Group = { name: string; items: { slug: string; text: string }[] };
const KEY = "punchlist:ship";
const heard = new Set<() => void>();
let memory = "[]";
const read = () => { try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; } };
function write(v: string[]) {
  memory = JSON.stringify(v);
  try { localStorage.setItem(KEY, memory); } catch { /* Private mode: ticks last until the page closes. */ }
  heard.forEach((f) => f());
}
function listen(f: () => void) {
  heard.add(f);
  window.addEventListener("storage", f);
  return () => { heard.delete(f); window.removeEventListener("storage", f); };
}
function parse(raw: string): Set<string> {
  try { const v = JSON.parse(raw); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []); } catch { return new Set(); }
}

export function ShipList({ groups }: { groups: Group[] }) {
  const done = parse(useSyncExternalStore(listen, read, () => "[]"));
  const all = groups.flatMap((g) => g.items);
  const count = all.filter((i) => done.has(i.slug)).length;
  const toggle = (slug: string) => { const next = new Set(done); if (!next.delete(slug)) next.add(slug); write([...next]); };
  const text = groups.map((g) => `## ${g.name}\n${g.items.map((i) => `- [${done.has(i.slug) ? "x" : " "}] ${i.text}`).join("\n")}`).join("\n\n");
  return (
    <>
      <div className="ship-bar">
        <p aria-live="polite"><b>{count}</b> of {all.length} done</p>
        <Copy text={text} label="Copy as Markdown" />
        {count > 0 && <button type="button" className="link" onClick={() => write([])}>Clear ticks</button>}
      </div>
      {groups.map((g) => (
        <section key={g.name} className="ship">
          <h2>{g.name}</h2>
          <ul>
            {g.items.map((i) => (
              <li key={i.slug}>
                <label><input type="checkbox" checked={done.has(i.slug)} onChange={() => toggle(i.slug)} /><span>{i.text}</span></label>
                <Link href={`/learn/${i.slug}`} aria-label={`How to check: ${i.text}`}>How to check</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
