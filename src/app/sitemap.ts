import type { MetadataRoute } from "next";
import { LESSONS } from "@/content/lessons";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/check", "/learn", ...LESSONS.map((l) => `/learn/${l.slug}`), "/prompts", "/ship", "/research", "/about"].map((p) => ({ url: SITE + p }));
}
