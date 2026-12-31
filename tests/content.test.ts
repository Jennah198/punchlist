import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LESSONS } from "@/content/lessons";
import { PROMPTS } from "@/content/prompts";
import { SKILLS } from "@/content/skills";
import { SOURCES } from "@/content/sources";
import { TRACKS } from "@/content/types";
import { RULES } from "@/lib/rules";

describe("content", () => {
  it("has no duplicate ids and no broken references", () => {
    for (const ids of [LESSONS.map((l) => l.slug), PROMPTS.map((p) => p.id), SOURCES.map((s) => s.id), RULES.map((r) => r.id), SKILLS.map((s) => s.repo + s.name)]) {
      expect(new Set(ids).size).toBe(ids.length);
    }
    const slugs = new Set(LESSONS.map((l) => l.slug)), sources = new Set(SOURCES.map((s) => s.id));
    for (const r of RULES) expect(slugs.has(r.lesson!), r.id).toBe(true);
    for (const l of LESSONS) for (const s of l.sources ?? []) expect(sources.has(s), `${l.slug}: ${s}`).toBe(true);
    for (const t of Object.keys(TRACKS)) expect(LESSONS.some((l) => l.track === t), t).toBe(true);
  });

  it("follows its own advice on words", () => {
    const folder = new URL("../src/content/", import.meta.url);
    const text = readdirSync(folder).map((f) => readFileSync(new URL(f, folder), "utf8")).join("\n");
    expect(text).not.toMatch(/\u2014/);
  });
});
