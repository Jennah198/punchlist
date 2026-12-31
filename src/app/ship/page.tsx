import type { Metadata } from "next";
import { ShipList } from "@/components/ShipList";
import { LESSONS } from "@/content/lessons";
import { TRACKS, type Track } from "@/content/types";

export const metadata: Metadata = { title: "Before you ship", description: "The list to walk through before you show your app to real people." };

export default function Page() {
  const groups = (Object.keys(TRACKS) as Track[]).map((t) => ({ name: TRACKS[t].name, items: LESSONS.filter((l) => l.track === t).map((l) => ({ slug: l.slug, text: l.check })) }));
  return (
    <div className="page wrap">
      <h1>Before you ship</h1>
      <p className="lead">Tick a line only when you have seen it with your own eyes. If you can do just one group today, do security. Your ticks stay in this browser.</p>
      <ShipList groups={groups} />
    </div>
  );
}
