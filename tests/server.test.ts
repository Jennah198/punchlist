import http from "node:http";
import { describe, expect, it } from "vitest";
import { createLimit } from "@/lib/server/limit";
import { isPublicIp, parseTarget, startGuard } from "@/lib/server/net";
import { findSecrets } from "@/lib/server/secrets";

describe("addresses", () => {
  it("only calls ordinary internet addresses public", () => {
    for (const ip of ["8.8.8.8", "1.1.1.1", "172.15.0.1", "172.32.0.1", "2606:4700::1111"]) expect(isPublicIp(ip), ip).toBe(true);
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255",
      "::1", "::", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "64:ff9b::7f00:1", "2002:7f00:1::", "2001:db8::1", "nonsense"]) expect(isPublicIp(ip), ip).toBe(false);
  });

  it("accepts what people type and refuses what isn't a public site", () => {
    expect(parseTarget(" example.com/a?b=1#c ").href).toBe("https://example.com/a?b=1");
    expect(parseTarget("http://example.com").href).toBe("http://example.com/");
    for (const bad of ["", "hello", "ftp://example.com", "file:///etc/passwd", "javascript://x.com/%0aalert(1)", "http://localhost:3000", "http://127.0.0.1", "http://2130706433", "http://0x7f.1",
      "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://169.254.169.254/latest", "http://a:b@example.com", "https://example.com:8443", "http://db.internal", "http://printer.local", "http://localhost."]) {
      expect(() => parseTarget(bad), bad).toThrow();
    }
  });

  it("refuses a public name that points inside, even when only one answer does", async () => {
    const guard = await startGuard({ resolve: async () => ["93.184.216.34", "10.0.0.1"] });
    const status = await new Promise((ok) => http.get({ host: "127.0.0.1", port: guard.port, path: "http://sneaky.example/", headers: { host: "sneaky.example" } }, (r) => { r.resume(); ok(r.statusCode); }));
    const tunnel = await new Promise((ok) => http.request({ host: "127.0.0.1", port: guard.port, method: "CONNECT", path: "sneaky.example:443" }).on("connect", (r, s) => { s.destroy(); ok(r.statusCode); }).end());
    const ssh = await new Promise((ok) => http.request({ host: "127.0.0.1", port: guard.port, method: "CONNECT", path: "8.8.8.8:22" }).on("connect", (r, s) => { s.destroy(); ok(r.statusCode); }).end());
    expect([status, tunnel, ssh]).toEqual([403, 403, 403]);
    await guard.close();
  });
});

describe("limits", () => {
  it("counts per visitor, caps how many run at once, and forgets with time", () => {
    const limit = createLimit({ perVisitor: 2, windowMs: 1000, atOnce: 2 });
    const a = limit.enter("a", 0) as () => void;
    const b = limit.enter("b", 0) as () => void;
    expect(limit.enter("c", 0)).toBe(15);
    a(); a(); b();
    expect(typeof limit.enter("a", 10)).toBe("function");
    expect(limit.enter("a", 20)).toBe(1);
    expect(typeof limit.enter("a", 1500)).toBe("function");
  });
});

describe("secrets", () => {
  // Built from pieces so that secret scanners don't mistake the test for a leak.
  const jwt = (role: string) => ["eyJhbGciOiJIUzI1NiJ9", Buffer.from(JSON.stringify({ role })).toString("base64url"), "x".repeat(30)].join(".");
  it("knows private keys from public ones", () => {
    expect(findSecrets("k='" + "sk_li" + "ve_" + "a1".repeat(12) + "'")).toHaveLength(1);
    expect(findSecrets(jwt("service_role"))).toEqual(["Supabase service_role key"]);
    expect(findSecrets(jwt("anon"))).toEqual([]);
    expect(findSecrets("pk_live_" + "a1".repeat(12) + " sk_live_... AIza" + "a".repeat(35))).toEqual([]);
  });
});
