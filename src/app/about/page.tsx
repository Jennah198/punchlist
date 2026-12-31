import type { Metadata } from "next";
import { RULES } from "@/lib/rules";
import { REPO } from "@/lib/site";
import { GROUPS } from "@/lib/words";
import type { Group } from "@/lib/types";

export const metadata: Metadata = { title: "How the checker works", description: "What Punchlist looks at, what it can't see, and what happens to your data." };

export default function Page() {
  return (
    <div className="page wrap">
      <h1>How the checker works</h1>
      <p className="lead">It opens the page in a real browser, measures what is there, and compares it with {RULES.length} fixed rules. No AI is involved unless you ask for it.</p>
      <h2>With a link</h2>
      <p>The page is opened at 1,280 and 390 pixels wide and scrolled once to the end. We read the size, colour, font, spacing and text of each visible element, the response headers, the errors, and the scripts the page loads. We also ask for one address that shouldn&apos;t exist, to see if the site says so. We never log in, send forms, or test for holes by attacking.</p>
      <h2>With a screenshot</h2>
      <p>Your browser looks at the colours and the balance of the first screen. That is all a picture can prove. For layout, hierarchy and words, use the prompt with any AI chat, or your own Gemini or Claude key.</p>
      <h2>What it can&apos;t tell you</h2>
      <ul className="dots">
        <li>Whether an AI made the page. People use gradients too, and a good designer can break any of these rules on purpose.</li>
        <li>Whether your app is secure. The worst holes are on the server and in the database, where a visitor can&apos;t look. Use the security lessons and the review prompt.</li>
        <li>Anything behind a login, or on a site that turns automated visitors away.</li>
        <li>Text over pictures and gradients. We skip contrast there instead of guessing.</li>
      </ul>
      <h2>Your data</h2>
      <p>Addresses, results and screenshots are not saved. Pictures you upload are read inside your browser. If you use your own AI key, your browser sends the picture straight to Google or Anthropic, and their terms apply. The key isn&apos;t stored. We count checks per network address in memory for ten minutes, to prevent abuse. The ticks on the shipping list stay in your browser. There are no cookies and no trackers.</p>
      <p>If we see something shaped like a private key in a page&apos;s code, we name the kind of key and nothing else.</p>
      <h2>Every rule</h2>
      {(Object.keys(GROUPS) as Group[]).map((g) => (
        <section key={g}><h3>{GROUPS[g]}</h3><ul className="dots">{RULES.filter((r) => r.group === g).map((r) => <li key={r.id}>{r.title}</li>)}</ul></section>
      ))}
      <p>The <a href={`${REPO}/blob/main/src/lib/rules.ts`}>exact limits are in the code</a>. Several design rules follow <a href="https://github.com/heydamir/unslop">unslop</a> by Damir Sokolovsky (CC BY 4.0).</p>
    </div>
  );
}
