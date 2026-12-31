import Link from "next/link";
import { Demo } from "@/components/Demo";
import { LESSONS } from "@/content/lessons";
import { PROMPTS } from "@/content/prompts";
import { TRACKS, type Track } from "@/content/types";

const FACTS = [
  { big: "44%", text: "of coding tasks given to AI models came back with a known security hole.", from: "Veracode, July 2026", id: "veracode" },
  { big: "1.7×", text: "as many issues in pull requests written with AI as in the others.", from: "CodeRabbit, December 2025", id: "coderabbit" },
  { big: "1.5 million", text: "API tokens exposed by one vibe coded app, because one database setting was never turned on.", from: "Wiz, February 2026", id: "moltbook" },
];

export default function Home() {
  return (
    <>
      <section className="wrap wide hero">
        <div className="hero-text">
          <h1>Walk your site before your users do</h1>
          <p className="lead">Paste a link or drop a screenshot. Punchlist puts tape on the spots that look vibe coded, break on a phone or leave a door open, and tells you what to change.</p>
          <form className="ask" action="/check">
            <label htmlFor="url">Web address</label>
            <div>
              <input id="url" name="url" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="yoursite.com" required maxLength={2000} />
              <button className="btn main">Check it</button>
            </div>
          </form>
          <p><Link href="/check">Use a screenshot instead</Link></p>
        </div>
        <Demo />
      </section>

      <section className="wrap wide band">
        <h2>It worked in the demo</h2>
        <p className="lead">The AI builds what you asked for. These are the {LESSONS.length} things experienced developers check that nobody told you to ask about.</p>
        <div className="index">
          {(Object.keys(TRACKS) as Track[]).map((t) => (
            <div key={t} className="index-row">
              <h3><Link href={`/learn#${t}`}>{TRACKS[t].name}</Link></h3>
              <ul>{LESSONS.filter((l) => l.track === t).map((l) => <li key={l.slug}><Link href={`/learn/${l.slug}`}>{l.title}</Link></li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap wide band facts">
        <h2>Why bother</h2>
        <dl>
          {FACTS.map((f) => (
            <div key={f.id}><dt>{f.big}</dt><dd>{f.text} <Link href={`/research#${f.id}`}>{f.from}</Link></dd></div>
          ))}
        </dl>
      </section>

      <section className="wrap wide band next">
        <div><h2><Link href="/prompts">Prompts and skills</Link></h2><p>{PROMPTS.length} prompts to copy, from the first idea to the last check, and the agent skills worth installing.</p></div>
        <div><h2><Link href="/ship">Before you ship</Link></h2><p>One line for every lesson. Tick them off, and see how to test each one.</p></div>
      </section>
    </>
  );
}
