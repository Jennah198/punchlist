import type { Metadata } from "next";
import { SOURCES } from "@/content/sources";

export const metadata: Metadata = { title: "Research and sources", description: "What the lessons and checks are based on, and how far to trust each source." };

export default function Page() {
  return (
    <div className="page wrap">
      <h1>Research and sources</h1>
      <p className="lead">The security and code numbers come from reports and real incidents. The signs of generated design come from designers and developers comparing notes. We found no proper study on those, so treat them as informed opinion.</p>
      <p>Three things came up again and again. Generated code is written for one user with good data. It leaves out the checks you don&apos;t ask for. And it looks finished long before it is.</p>
      <ul className="sources">
        {SOURCES.map((s) => (
          <li key={s.id} id={s.id}>
            <h2><a href={s.url}>{s.name}</a></h2>
            <p className="soft">{s.date}</p>
            <p>{s.says}</p>
            {s.careful && <p className="soft"><b>Keep in mind:</b> {s.careful}</p>}
          </li>
        ))}
      </ul>
      <p className="soft">Lessons without a source are common engineering practice, put in our own words. If something here is wrong, open an issue on GitHub.</p>
    </div>
  );
}
