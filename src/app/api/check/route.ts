import { z } from "zod";
import { judge } from "@/lib/rules";
import { createLimit } from "@/lib/server/limit";
import { BadAddress, parseTarget } from "@/lib/server/net";
import { visit, VisitFailed } from "@/lib/server/visit";
import type { Report } from "@/lib/types";

export const maxDuration = 90;

const Body = z.object({ url: z.string().max(2000) });
const limit = createLimit({ perVisitor: 8, windowMs: 10 * 60_000, atOnce: 3 });

function fail(status: number, error: string, extra: HeadersInit = {}) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store", ...extra } });
}

export async function POST(request: Request) {
  // Only this site's own pages may start a check, so other sites can't spend our visitors' allowance.
  if ((request.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin") return fail(403, "Start a check from this site.");
  if (Number(request.headers.get("content-length") ?? 0) > 4000) return fail(413, "That request is too large.");

  let target: URL;
  try {
    target = parseTarget(Body.parse(JSON.parse((await request.text()).slice(0, 4000))).url);
  } catch (e) {
    return fail(400, e instanceof BadAddress ? e.message : "Send a web address to check.");
  }

  // Vercel sets this header itself. On another host, make sure your proxy overwrites it.
  const who = request.headers.get("x-real-ip") ?? "local";
  const leave = limit.enter(who);
  if (typeof leave === "number") {
    const wait = leave < 60 ? `${leave} seconds` : `${Math.ceil(leave / 60)} minutes`;
    return fail(429, `The checker is busy or you've used your checks for now. Try again in ${wait}.`, { "Retry-After": String(leave) });
  }
  try {
    const { visit: seen, shots, notes } = await visit(target);
    const report: Report = { url: seen.url, title: seen.desktop.title, checkedAt: new Date().toISOString(), shots, notes, ...judge(seen) };
    return Response.json(report, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof VisitFailed) return fail(422, e.message);
    console.error("check failed", e);
    return fail(500, "Something went wrong on our side. Try again in a minute.");
  } finally {
    leave();
  }
}
