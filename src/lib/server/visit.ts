import "server-only";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import type { PageData, Req, Shot, View, Visit } from "../types";
import { collect } from "./collect";
import { startGuard, type GuardOptions } from "./net";
import { findSecrets, usesSupabase } from "./secrets";

export class VisitFailed extends Error {}

const SIZES: Record<View, { width: number; height: number; maxHeight: number }> = {
  desktop: { width: 1280, height: 800, maxHeight: 6000 },
  phone: { width: 390, height: 844, maxHeight: 5000 },
};
const MAX_SHOT_BYTES = 1_400_000;

/**
 * The bundled browser unpacks itself on first use, and treats a half-unpacked file as ready. Without
 * one shared wait, two first visitors at the same moment would make each other fail.
 */
let unpacked: Promise<string> | undefined;
async function bundled() {
  const { default: chromium } = await import("@sparticuz/chromium");
  unpacked ??= chromium.executablePath();
  unpacked.catch(() => { unpacked = undefined; });
  return { args: chromium.args, path: await unpacked };
}

async function launch(proxyPort: number): Promise<Browser> {
  const guard = [
    `--proxy-server=http://127.0.0.1:${proxyPort}`,
    // Chrome skips the proxy for localhost unless told not to.
    "--proxy-bypass-list=<-loopback>",
    "--force-webrtc-ip-handling-policy=disable_non_proxied_udp",
    "--disable-quic",
    "--hide-scrollbars",
  ];
  const local = [process.env.CHROME_PATH, "/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
  if (local && !process.env.VERCEL) return puppeteer.launch({ executablePath: local, headless: true, args: guard });
  const { args, path } = await bundled();
  return puppeteer.launch({
    args: [...(await puppeteer.defaultArgs({ args, headless: "shell" })), ...guard],
    executablePath: path,
    headless: "shell",
  });
}

async function settle(page: Page) {
  await page.waitForNetworkIdle({ idleTime: 500, timeout: 4000 }).catch(() => {});
}

async function shoot(page: Page, view: View, docH: number): Promise<Shot> {
  const { width, maxHeight } = SIZES[view];
  const height = Math.max(1, Math.min(docH, maxHeight));
  for (const quality of [72, 50, 30]) {
    const data = await page.screenshot({ type: "jpeg", quality, encoding: "base64", clip: { x: 0, y: 0, width, height }, captureBeyondViewport: true });
    if (data.length <= MAX_SHOT_BYTES || quality === 30) {
      return { src: `data:image/jpeg;base64,${data}`, width, height, cut: docH > maxHeight };
    }
  }
  throw new VisitFailed("The screenshot didn't work.");
}

/** Scrolls through once so that images and sections that load on scroll are there, then goes back up. */
async function wake(page: Page) {
  await page.evaluate(async () => {
    const end = Math.min(document.documentElement.scrollHeight, 9000);
    for (let y = 0; y < end; y += 600) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    await new Promise((r) => setTimeout(r, 400));
  });
}

export async function visit(target: URL, options: GuardOptions = {}): Promise<{ visit: Visit; shots: Partial<Record<View, Shot>>; notes: string[] }> {
  const guard = await startGuard(options);
  let browser: Browser | undefined;
  // Whatever hangs inside the page, the browser is gone after this long.
  const limit = setTimeout(() => void browser?.close().catch(() => {}), 50_000);
  try {
    browser = await launch(guard.port);
    const page = await browser.newPage();
    const cdp = await page.createCDPSession();
    await cdp.send("Browser.setDownloadBehavior", { behavior: "deny" });
    page.on("dialog", (d) => void d.dismiss().catch(() => {}));
    let probing = false;
    browser.on("targetcreated", async (t) => {
      if (probing) return;
      const extra = t.type() === "page" ? await t.page().catch(() => null) : null;
      if (extra && extra !== page) await extra.close().catch(() => {});
    });

    const requests = new Map<string, Req>();
    const errors: string[] = [];
    const secrets = new Set<string>();
    let supabase = false;
    let scripts = 0;
    let watching = true;
    const reading: Promise<void>[] = [];
    const scan = (text: string) => {
      const part = text.slice(0, 3_000_000);
      findSecrets(part).forEach((k) => secrets.add(k));
      supabase ||= usesSupabase(part);
    };

    await cdp.send("Network.enable");
    cdp.on("Network.responseReceived", (e) => {
      if (watching && requests.size < 1000 && /^https?:/.test(e.response.url)) {
        requests.set(e.requestId, { url: e.response.url, type: e.type.toLowerCase(), status: e.response.status, bytes: 0 });
      }
    });
    cdp.on("Network.loadingFinished", (e) => {
      const r = requests.get(e.requestId);
      if (r) r.bytes = e.encodedDataLength;
    });
    page.on("pageerror", (e) => { if (watching && errors.length < 20) errors.push(String((e as Error)?.message ?? e).slice(0, 200)); });
    page.on("response", (res) => {
      if (res.request().resourceType() === "script" && res.ok() && scripts++ < 60) {
        reading.push(res.text().then(scan, () => {}));
      }
    });

    await page.setViewport({ width: SIZES.desktop.width, height: SIZES.desktop.height });
    let main = null;
    try {
      main = await page.goto(target.href, { waitUntil: "load", timeout: 25_000 });
    } catch (e) {
      const text = String((e as Error).message);
      if (guard.blocked.length && page.url() === "about:blank") throw new VisitFailed("That address leads to a private network, so it can't be opened from here.");
      if (/ERR_NAME_NOT_RESOLVED|ERR_TUNNEL|ERR_CONNECTION|ERR_ADDRESS|ERR_EMPTY/.test(text)) {
        throw new VisitFailed("Nothing answered at that address. Check the spelling, and that the site is live.");
      }
      if (/ERR_ABORTED/.test(text)) throw new VisitFailed("That address is a file, not a web page.");
      if (/ERR_CERT|ERR_SSL/.test(text)) throw new VisitFailed("The site's security certificate isn't valid, so browsers warn people away. Fix that first.");
      // A page that never stops loading can still be looked at.
      if (!/timeout/i.test(text) || page.url() === "about:blank") throw new VisitFailed("The page didn't open. It may be down or very slow.");
    }
    const status = main?.status() ?? 200;
    if (status === 403 && guard.blocked.includes(new URL(main!.url()).hostname)) throw new VisitFailed("That address leads to a private network, so it can't be opened from here.");
    const type = main?.headers()["content-type"] ?? "text/html";
    if (!/html/.test(type)) throw new VisitFailed("That address is a file, not a web page.");
    if (/^(just a moment|attention required|access denied|vercel security checkpoint)/i.test(await page.title()) || [401, 403, 429, 503].includes(status)) {
      throw new VisitFailed("This site turns automated visitors away or needs a login. Upload a screenshot instead.");
    }
    if (status >= 400) throw new VisitFailed(`The site answered with an error (${status}). Check the address.`);

    await settle(page);
    await wake(page);
    await settle(page);
    await page.evaluate(() => document.fonts.ready.then(() => true)).catch(() => {});
    if (main) scan(await main.text().catch(() => ""));

    const desktop = (await page.evaluate(collect, 5000)) as PageData;
    if (desktop.els.length < 3) throw new VisitFailed("The page came up empty. It may need a login, or it may crash for new visitors.");
    const shots: Partial<Record<View, Shot>> = { desktop: await shoot(page, "desktop", desktop.docH) };
    const finalUrl = page.url();
    const cookies = (await page.cookies()).map((c) => ({ name: c.name, secure: c.secure, httpOnly: !!c.httpOnly }));
    watching = false;

    const notes: string[] = [];
    let phone: PageData | null = null;
    try {
      await page.setViewport({ width: SIZES.phone.width, height: SIZES.phone.height });
      await new Promise((r) => setTimeout(r, 500));
      await wake(page);
      phone = (await page.evaluate(collect, 5000)) as PageData;
      shots.phone = await shoot(page, "phone", phone.docH);
    } catch {
      phone = null;
      notes.push("The phone-sized view didn't finish, so those checks were skipped.");
    }

    let missingPage: number | null = null;
    try {
      probing = true;
      const probe = await browser.newPage().catch(() => null);
      if (probe) {
        const res = await probe.goto(new URL(`/punchlist-${randomUUID().slice(0, 8)}`, finalUrl).href, { waitUntil: "domcontentloaded", timeout: 6000 });
        missingPage = res?.status() ?? null;
        await probe.close();
      }
    } catch {
      // Not important enough to fail the visit.
    }
    await Promise.race([Promise.all(reading), new Promise((r) => setTimeout(r, 2000))]);

    if (desktop.cut) notes.push("This page is very large. Only the first 5,000 elements were checked.");
    return {
      visit: {
        url: finalUrl, desktop, phone, headers: main?.headers() ?? {}, cookies,
        requests: [...requests.values()], errors: [...new Set(errors)], secrets: [...secrets], supabase, missingPage,
      },
      shots,
      notes,
    };
  } catch (e) {
    if (e instanceof VisitFailed) throw e;
    console.error("visit failed", (e as Error).message);
    throw new VisitFailed("The page took too long or crashed while it was being checked. Try again, or upload a screenshot.");
  } finally {
    clearTimeout(limit);
    await browser?.close().catch(() => {});
    await guard.close();
  }
}
