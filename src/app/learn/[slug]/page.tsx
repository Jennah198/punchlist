import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Copy } from "@/components/Copy";
import { lessonBySlug, LESSONS } from "@/content/lessons";
import { SOURCES } from "@/content/sources";
import { TRACKS } from "@/content/types";

export async function generateMetadata({ params }: PageProps<"/learn/[slug]">): Promise<Metadata> {
  const lesson = lessonBySlug((await params).slug);
  return lesson ? { title: lesson.title, description: lesson.short } : {};
}

export default async function Page({ params }: PageProps<"/learn/[slug]">) {
  const lesson = lessonBySlug((await params).slug);
  if (!lesson) notFound();
  const i = LESSONS.indexOf(lesson);
  const next = LESSONS[i + 1];
  const sources = SOURCES.filter((s) => lesson.sources?.includes(s.id));
  return (
    <article className="page wrap lesson">
      <p className="crumb"><Link href={`/learn#${lesson.track}`}>{TRACKS[lesson.track].name}</Link></p>
      <h1>{lesson.title}</h1>
      <p className="lead">{lesson.short}</p>
      <div className="twoup">
        <section><h2>In the demo</h2><p>{lesson.demo}</p></section>
        <section><h2>With real people</h2><p>{lesson.breaks}</p></section>
      </div>
      <section><h2>What a senior does</h2><ul className="dots">{lesson.senior.map((s) => <li key={s}>{s}</li>)}</ul></section>
      {lesson.code && (
        <section>
          <h2>{lesson.track === "screen" && lesson.slug !== "everyone" ? "Compare" : "In code"}</h2>
          <div className="codes">
            <figure><figcaption>Often generated</figcaption><pre tabIndex={0}><code>{lesson.code.bad}</code></pre></figure>
            <figure><figcaption>Better</figcaption><pre tabIndex={0}><code>{lesson.code.good}</code></pre></figure>
          </div>
          {lesson.code.note && <p className="soft">{lesson.code.note}</p>}
        </section>
      )}
      <section className="try"><h2>Test your own app</h2><ol>{lesson.test.map((s) => <li key={s}>{s}</li>)}</ol></section>
      <section>
        <div className="with-btn"><h2>Prompt for your agent</h2><Copy text={lesson.prompt} label="Copy prompt" /></div>
        <blockquote className="prompt">{lesson.prompt}</blockquote>
      </section>
      {sources.length > 0 && (
        <section><h2>Where this comes from</h2><ul className="plain">{sources.map((s) => <li key={s.id}><a href={s.url}>{s.name}</a>, {s.date}</li>)}</ul></section>
      )}
      {next && <p className="onward">Next: <Link href={`/learn/${next.slug}`}>{next.title}</Link></p>}
    </article>
  );
}
