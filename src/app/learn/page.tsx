import type { Metadata } from "next";
import Link from "next/link";
import { LESSONS } from "@/content/lessons";
import { TRACKS, type Track } from "@/content/types";

export const metadata: Metadata = { title: "Learn", description: "What experienced developers know about security, crashes, databases, architecture, testing and design, in plain words." };

export default function Page() {
  return (
    <div className="page wrap wide">
      <h1>What seniors know that the AI doesn&apos;t mention</h1>
      <p className="lead">Each lesson says why the demo looked fine, what goes wrong with real people, how to test your own app for it, and a prompt that fixes it. New here? Start with the first three on security.</p>
      {(Object.keys(TRACKS) as Track[]).map((t) => (
        <section key={t} id={t} className="track">
          <div><h2>{TRACKS[t].name}</h2><p className="soft">{TRACKS[t].line}</p></div>
          <ul>
            {LESSONS.filter((l) => l.track === t).map((l) => (
              <li key={l.slug}><Link href={`/learn/${l.slug}`}><b>{l.title}</b><span>{l.short}</span></Link></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
