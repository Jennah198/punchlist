import type { Metadata } from "next";
import { Copy } from "@/components/Copy";
import { PROMPTS } from "@/content/prompts";
import { installCommand, SKILLS, SKILLS_CHECKED, skillUrl, TOOLS } from "@/content/skills";

export const metadata: Metadata = { title: "Prompts and skills", description: "Prompts to copy for every stage of building with an AI agent, and the agent skills worth installing." };

const unique = <T,>(items: T[]) => [...new Set(items)];

export default function Page() {
  return (
    <div className="page wrap wide">
      <h1>Prompts and skills</h1>
      <p className="lead">A good prompt says what must be true at the end and how to prove it. Replace the parts in [brackets] and read what comes back.</p>
      <nav className="jump" aria-label="On this page">
        {unique(PROMPTS.map((p) => p.stage)).map((s) => <a key={s} href={`#${s.replaceAll(" ", "-").toLowerCase()}`}>{s}</a>)}
        <a href="#skills">Skills</a><a href="#habits">Habits</a>
      </nav>
      {unique(PROMPTS.map((p) => p.stage)).map((stage) => (
        <section key={stage} id={stage.replaceAll(" ", "-").toLowerCase()} className="track">
          <div><h2>{stage}</h2></div>
          <div className="prompts">
            {PROMPTS.filter((p) => p.stage === stage).map((p) => (
              <details key={p.id} id={p.id}>
                <summary><b>{p.name}</b><span>{p.when}</span></summary>
                <pre className="prompt" tabIndex={0}>{p.text}</pre>
                <Copy text={p.text} label="Copy prompt" />
              </details>
            ))}
          </div>
        </section>
      ))}

      <section id="skills" className="track">
        <div>
          <h2>Skills</h2>
          <p className="soft">A skill is a folder of instructions your agent loads when it needs them. Start with three or four. Too many get in each other&apos;s way.</p>
          <p className="soft"><b>Read a skill before you install it.</b> It acts with all of your agent&apos;s permissions, and anyone can publish one. We confirmed that each of these exists on {SKILLS_CHECKED}. We have not audited them.</p>
        </div>
        <div>
          {unique(SKILLS.map((s) => s.group)).map((g) => (
            <div key={g} className="skills">
              <h3>{g}</h3>
              <ul>
                {SKILLS.filter((s) => s.group === g).map((s) => (
                  <li key={s.repo + s.name}>
                    <div><a href={skillUrl(s)}><b>{s.name}</b></a> <span className="soft">{s.repo}</span><p>{s.what} Use it {s.use[0].toLowerCase() + s.use.slice(1)}</p></div>
                    <Copy text={installCommand(s)} label="Copy install" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="skills">
            <h3>Tools beside them</h3>
            <ul>{TOOLS.map((t) => <li key={t.name}><div><a href={t.url}><b>{t.name}</b></a><p>{t.what}</p></div></li>)}</ul>
          </div>
        </div>
      </section>

      <section id="habits" className="track">
        <div><h2>Habits</h2><p className="soft">They matter more than any single prompt.</p></div>
        <ul className="dots">
          <li><b>Give it a way to check itself.</b> A test, a build or a screenshot turns “looks right” into “is right”.</li>
          <li><b>One thing per conversation.</b> Long chats get worse. Start fresh for each task and after two failed fixes.</li>
          <li><b>Commit when it works,</b> before you ask for the next thing. Then every mistake costs one minute.</li>
          <li><b>Read the diff.</b> If it is too long to read, it was too big to ask for.</li>
          <li><b>Show, don&apos;t describe.</b> The full error text, a screenshot or an example file beats three paragraphs.</li>
          <li><b>Ask “what would break this?”</b> before “is this good?”. Agents like to agree with you.</li>
          <li><b>Keep it away from live data.</b> Let it write the command, and run the dangerous ones yourself.</li>
        </ul>
      </section>
    </div>
  );
}
