import type { Metadata } from "next";
import { Checker } from "@/components/Checker";

export const metadata: Metadata = { title: "Check a site", description: "Paste a link or drop a screenshot and see which spots look generated, break or leak, and what to change." };

export default async function Page({ searchParams }: PageProps<"/check">) {
  const { url } = await searchParams;
  const initial = typeof url === "string" ? url.slice(0, 2000) : "";
  return <div className="page"><Checker key={initial} initial={initial} /></div>;
}
