import { readFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { judge } from "@/lib/rules";
import { visit } from "@/lib/server/visit";

/** Opens two real pages in a real browser: one full of tells, one made with care. */
const file = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const role = Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url");
let server: http.Server;
let port = 0;
let insideHits = 0;

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const vibe = req.headers.host === "vibe.example";
    if (req.headers.host?.startsWith("127.")) insideHits++;
    const send = (type: string, body: string | Buffer, status = 200, more = {}) => res.writeHead(status, { "content-type": type, ...more }).end(body);
    if (req.url === "/pic.svg") return send("image/svg+xml", '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180"><rect width="300" height="180" fill="#c96"/></svg>');
    if (req.url === "/app.js") return send("text/javascript", `const k="eyJhbGciOiJIUzI1NiJ9.${role}.abcdefghijklmnopqrstuvwxyz";fetch("/api/none");fetch("http://127.0.0.1:${port}/inside").catch(()=>{});missing.thing()`);
    if (req.url === "/file") return send("application/pdf", "x");
    if (req.url === "/login") return send("text/html", "no", 403);
    if (vibe && req.url !== "/api/none") return send("text/html", file("vibe.html"), 200, { "set-cookie": "session_token=1" });
    if (req.url === "/") return send("text/html", file("clean.html"), 200, { "x-content-type-options": "nosniff", "content-security-policy": "frame-ancestors 'none'" });
    send("text/html", "<h1>Not found</h1>", 404);
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  port = (server.address() as AddressInfo).port;
});
afterAll(() => { server.close(); });
const open = (url: string) => visit(new URL(url), { fixtures: { "vibe.example": port, "clean.example": port } });

describe.concurrent("a real visit", () => {
  it("lists what is wrong with a generated page, and where", async () => {
    const { visit: v, shots } = await open("http://vibe.example/");
    const { findings } = judge(v);
    const ids = findings.map((f) => f.id);
    for (const id of [
      "violet-gradient", "gradient-text", "hero-pill", "same-cards", "emoji-icons", "shouty-labels", "glow", "glass", "endless-motion", "all-centred", "default-font",
      "hype", "claims", "filler", "default-title", "share-card", "contrast", "phone-overflow", "small-targets", "zoom", "alt", "names", "language", "dead-links",
      "script-errors", "failed-requests", "missing-page", "secret-keys", "https", "headers", "cookies",
    ]) expect(ids, id).toContain(id);
    for (const f of findings) {
      const shot = shots[f.view]!;
      for (const s of f.spots) {
        expect(s.w * s.h, f.id).toBeGreaterThan(0);
        expect(s.x, f.id).toBeLessThan(shot.width);
      }
    }
    expect(shots.desktop!.src.startsWith("data:image/jpeg;base64,/9j/")).toBe(true);
    expect(JSON.stringify(findings)).not.toContain(role);
    expect(insideHits, "the page must not reach this machine").toBe(0);
  });

  it("leaves a careful page alone", async () => {
    const { visit: v } = await open("http://clean.example/");
    const { findings, passed } = judge(v);
    // The fixture server has no certificate, so only that is left to say.
    expect(findings.map((f) => f.id)).toEqual(["https"]);
    expect(passed.length).toBeGreaterThan(25);
  });

  it("explains files, closed doors and private addresses", async () => {
    await expect(open("http://clean.example/file")).rejects.toThrow("not a web page");
    await expect(open("http://clean.example/login")).rejects.toThrow("needs a login");
    await expect(visit(new URL("http://inner.example/"), { resolve: async () => ["10.0.0.5"] })).rejects.toThrow("private network");
    for (const url of ["http://nowhere.example/", "https://nowhere.example/"]) {
      await expect(visit(new URL(url), { resolve: async () => { throw new Error("ENOTFOUND"); } })).rejects.toThrow("Nothing answered");
    }
    await expect(visit(new URL("https://inner.example/"), { resolve: async () => ["127.0.0.1"] })).rejects.toThrow("private network");
  });
});
