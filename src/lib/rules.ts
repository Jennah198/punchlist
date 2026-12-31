import { contrast, hex, hsl, hueGap, isViolet, isVivid, over } from "./colour";
import type { El, Finding, PageData, Spot, View, Visit } from "./types";

/**
 * Every check the site makes, as plain functions over measurements. No AI is involved: the same page
 * gives the same list. `ok` is the line shown when a check runs and finds nothing.
 */
type Hit = { saw: string; spots?: Spot[]; view?: View; severity?: Finding["severity"] };
type Rule = Pick<Finding, "id" | "group" | "severity" | "title" | "fix" | "lesson"> & {
  ok?: string;
  /** Returns undefined when nothing is wrong, null when the check couldn't run. */
  look: (v: Visit) => Hit | null | undefined;
};

const MAX_SPOTS = 6;
const spot = ({ x, y, w, h }: El): Spot => ({ x, y, w, h });
const spots = (els: El[]) => els.slice(0, MAX_SPOTS).map(spot);
const n = (count: number, one: string, many = one + "s") => `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
const quote = (s: string, max = 60) => `“${s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s}”`;
const list = (items: string[], max = 4) => items.slice(0, max).join(", ") + (items.length > max ? ` and ${items.length - max} more` : "");

const EMOJI = /\p{Emoji_Presentation}/u;
const HYPE = /\b(supercharge|seamless(?:ly)?|unlock(?: the)? (?:power|potential|your)|unleash|revolutioni[sz]e|game.?chang(?:er|ing)|next.level|cutting.edge|elevate your|empower(?:ing)?|effortless(?:ly)?|reimagined?|(?:in|at) the speed of|harness the power|transform the way|10x|blazing(?:ly)? fast|all.in.one (?:platform|solution)|take .{3,30} to the next level)\b/i;
const CLAIM = /\b(?:trusted|loved|used) by (?:over |more than )?[\d,.]+\s?[kKmM]?\+?|\b[\d,.]+[kKmM]?\+ (?:happy |active |satisfied )?(?:users|customers|teams|developers|creators|companies|businesses)\b|\b99\.9+% (?:uptime|satisfaction)\b|\b\d+x (?:faster|more productive)\b/i;
const FILLER = /\b(lorem ipsum|dolor sit amet|your (?:company|tagline|headline|text) here|company name|john@example\.com|jane doe|john doe|acme (?:inc|corp)|placeholder text|coming soon|123 main st(?:reet)?|\(?555\)?[- ]\d{3}[- ]?\d{4})\b/i;
const DEFAULT_TITLE = /^(vite \+ (react|vue|svelte|solid|preact|lit)(?: \+ ts)?|create next app|react app|next\.js(?: app)?|lovable (?:app|generated project)|document|home|untitled|index|my app|v0 app|bolt app|app)$/i;
const BUILDER = /\b(?:made|built|edit|created|powered)\s+(?:with|by|in)\s+(lovable|bolt(?:\.new)?|v0|base44|replit|emergent|framer|durable)\b/i;
const UNCHOSEN = /^(inter|inter variable|geist|geist sans|roboto|poppins|space grotesk|arial|system-ui|ui-sans-serif|-apple-system|segoe ui)$/i;

const descendants = (els: El[], root: number) => {
  const inside = new Set([root]);
  const out: El[] = [];
  for (let i = root + 1; i < els.length; i++) {
    if (!inside.has(els[i].parent)) continue;
    inside.add(i);
    out.push(els[i]);
  }
  return out;
};
const topHeading = (p: PageData) =>
  p.els.find((e) => e.tag === "h1") ?? p.els.filter((e) => e.y < 900 && e.own && !e.inNav).sort((a, b) => b.size - a.size)[0];
const isButton = (e: El) => e.tag === "button" || (e.tag === "a" && !e.inText && (e.bg[3] > 0.5 || e.grad.length > 1) && e.h >= 28 && e.h <= 80 && e.w < 420);
const otherSite = (url: string, site: string) => {
  try { return new URL(url).hostname.split(".").slice(-2).join(".") !== new URL(site).hostname.split(".").slice(-2).join("."); } catch { return true; }
};

export const RULES: Rule[] = [
  // How it looks
  {
    id: "violet-gradient", group: "design", severity: 3, lesson: "defaults",
    title: "Indigo to violet gradient",
    fix: "Pick one colour that comes from what the product is about and use it only for the main action. Make the surfaces plain. If violet really is your brand, keep it flat and use it less.",
    ok: "No purple gradient",
    look: ({ desktop: p }) => {
      // Violet next to a clearly different hue. A fade within one colour is left alone.
      const hits = p.els.filter((e) => {
        const vivid = e.grad.filter((c) => c[3] > 0.1 && isVivid(c));
        return !e.clipText && e.w * e.h > 300 && vivid.some((a) => isViolet(a) && vivid.some((b) => hueGap(hsl(a).h, hsl(b).h) >= 12));
      });
      if (!hits.length) return;
      const c = hits[0].grad.filter((x) => x[3] > 0.1 && isVivid(x));
      return { saw: `${n(hits.length, "element")} with a gradient like ${c.slice(0, 3).map(hex).join(" to ")}.`, spots: spots(hits) };
    },
  },
  {
    id: "violet-button", group: "design", severity: 1, lesson: "defaults",
    title: "The default violet button",
    fix: "This shade is what most AI tools pick when nobody says otherwise. Choose the accent yourself, or keep it if it is your brand.",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => isButton(e) && e.grad.length < 2 && e.bg[3] > 0.8 && isViolet(e.bg));
      return hits.length ? { saw: `${n(hits.length, "button")} in ${hex(hits[0].bg)}.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "gradient-text", group: "design", severity: 3, lesson: "defaults",
    title: "Gradient text",
    fix: "Use one solid text colour. If a word matters most, make the sentence shorter instead of painting it.",
    ok: "Text is in solid colours",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.clipText && e.grad.length > 1);
      return hits.length ? { saw: `${quote(hits[0].text || hits[0].own || "Text")} is filled with a gradient.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "hero-pill", group: "design", severity: 2, lesson: "defaults",
    title: "Little pill above the headline",
    fix: "Delete it, or turn it into a plain link if it is real news. The headline should be the first thing read.",
    ok: "The headline comes first, with no badge above it",
    look: ({ desktop: p }) => {
      const h = topHeading(p);
      if (!h || h.y > 1000) return;
      const hit = p.els.find((e) => {
        const t = e.text || e.own;
        return !e.inNav && t.length > 2 && t.length <= 70 && e.h >= 16 && e.h <= 52 && e.w < 520 && e.radius >= e.h / 2 - 2 &&
          (e.bordered || e.bg[3] > 0.03 || e.grad.length > 1) && e.y + e.h <= h.y + 6 && h.y - (e.y + e.h) < 110;
      });
      return hit ? { saw: `${quote(hit.text || hit.own)} sits in a rounded badge over the headline.`, spots: [spot(hit)] } : undefined;
    },
  },
  {
    id: "same-cards", group: "design", severity: 2, lesson: "defaults",
    title: "Row of identical icon cards",
    fix: "Show the one thing people come for at a larger size, with a real screenshot or real data. Put the rest in a plain list, or cut it.",
    ok: "No row of matching icon cards",
    look: ({ desktop: p }) => {
      const kids = new Map<number, El[]>();
      for (const e of p.els) if (e.w >= 170 && e.w <= 620 && e.h >= 90 && e.h <= 620) kids.set(e.parent, [...(kids.get(e.parent) ?? []), e]);
      const found: El[] = [];
      let rows = 0;
      for (const group of kids.values()) {
        const row = group.filter((e) => Math.abs(e.y - group[0].y) < 5 && Math.abs(e.w - group[0].w) < 5);
        if (row.length < 3) continue;
        const alike = row.filter((card) => {
          const inside = descendants(p.els, card.i);
          const icon = inside.some((e) => (e.tag === "svg" && e.w <= 72) || (EMOJI.test(e.own) && e.own.length <= 4));
          const title = inside.some((e) => e.own && e.weight >= 500 && e.own.length <= 60);
          const line = inside.some((e) => e.own.length >= 25);
          const picture = inside.some((e) => e.tag === "img" && e.w > 120);
          return icon && title && line && !picture;
        });
        if (alike.length >= 3) { rows++; found.push(...alike); }
      }
      return found.length ? { saw: `${n(found.length, "card")} of the same size, each with an icon, a bold title and a line of text${rows > 1 ? `, in ${rows} rows` : ""}.`, spots: spots(found) } : undefined;
    },
  },
  {
    id: "emoji-icons", group: "design", severity: 2, lesson: "defaults",
    title: "Emoji used as icons",
    fix: "Replace them with one set of line icons at one size, or remove them. Emoji look different on every phone and a screen reader reads each one aloud.",
    ok: "No emoji standing in for icons",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.own && EMOJI.test(e.own) && (e.own.length <= 4 || (e.own.length <= 60 && (/^(h[1-6]|button|a|span|li|div)$/.test(e.tag)))));
      return hits.length >= 2 ? { saw: `${n(hits.length, "place")}, for example ${quote(hits[0].own, 40)}.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "shouty-labels", group: "design", severity: 1, lesson: "defaults",
    title: "Small spaced-out capitals over every section",
    fix: "Drop the label when the heading already says it. Where you need one, write it in normal case.",
    ok: "No rows of tiny capital labels",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.own.length >= 3 && e.own.length <= 40 && !e.inNav && e.size <= 15 && e.spacing >= 0.4 &&
        !/^(button|th|a|input)$/.test(e.tag) && (e.upper || (e.own === e.own.toUpperCase() && /[A-Z]{3}/.test(e.own))));
      return hits.length >= 3 ? { saw: `${n(hits.length, "label")} like ${list(hits.slice(0, 3).map((e) => quote(e.own.toUpperCase(), 24)))}.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "glow", group: "design", severity: 2, lesson: "defaults",
    title: "Coloured glow around things",
    fix: "Use a thin border or a small neutral shadow. If everything glows, nothing stands out.",
    ok: "Shadows are neutral",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.glow.some((g) => g.blur >= 14 && g.color[3] >= 0.15 && isVivid(g.color)));
      return hits.length >= 2 ? { saw: `${n(hits.length, "element")} with a coloured shadow, such as ${hex(hits[0].glow.find((g) => g.blur >= 14 && isVivid(g.color))!.color)}.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "glass", group: "design", severity: 1, lesson: "defaults",
    title: "Frosted glass everywhere",
    fix: "Keep blur for one thing that really floats over content, like a sticky header. It is also slow on cheap phones.",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.blur && !e.inNav);
      return hits.length >= 3 ? { saw: `${n(hits.length, "element")} blur what is behind them.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "stripe-cards", group: "design", severity: 1, lesson: "defaults",
    title: "Coloured stripe down the side of cards",
    fix: "Remove the stripe. Let the title or a small status word carry the meaning.",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.stripe && e.stripe[3] > 0.5 && isVivid(e.stripe) && e.tag !== "blockquote" && e.w > 150 && e.h > 40);
      return hits.length >= 2 ? { saw: `${n(hits.length, "box", "boxes")} with a thick coloured left edge.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "endless-motion", group: "design", severity: 2, lesson: "defaults",
    title: "Things that never stop moving",
    fix: "Stop the loop. Move something only when it answers a click or shows that work is going on, and respect the reduced motion setting.",
    ok: "Nothing pulses or floats without a reason",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.loop && !/spin|load|skelet|progress|marquee|ticker|caret|blink/i.test(e.loop));
      return hits.length >= 2 ? { saw: `${n(hits.length, "element")} on an endless animation (${list([...new Set(hits.map((e) => e.loop.split(",")[0]))], 3)}).`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "all-centred", group: "design", severity: 1, lesson: "defaults",
    title: "Everything is centred",
    fix: "Align text to the left and give the page a strong edge. Keep centring for one or two short lines.",
    ok: "Text has a clear edge to line up on",
    look: ({ desktop: p }) => {
      const blocks = p.els.filter((e) => /^(h[1-4]|p)$/.test(e.tag) && !e.inNav && e.w > 200 && (e.text || e.own).length > 12);
      const mid = blocks.filter((e) => e.align === "center");
      return blocks.length >= 6 && mid.length / blocks.length >= 0.7
        ? { saw: `${mid.length} of ${blocks.length} headings and paragraphs are centred.`, spots: spots(mid) } : undefined;
    },
  },
  {
    id: "default-font", group: "design", severity: 1, lesson: "defaults",
    title: "The font nobody chose",
    fix: "It may be a good font, but it is the one every tool starts with. Try two or three others on your own headline and pick one on purpose.",
    ok: "The typeface looks like a choice",
    look: ({ desktop: p }) => {
      const chars = new Map<string, number>();
      let all = 0;
      for (const e of p.els) if (e.own) { chars.set(e.family, (chars.get(e.family) ?? 0) + e.own.length); all += e.own.length; }
      const [family, used] = [...chars].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
      const plain = family.replace(/^_+|_[0-9a-f]{6}$|_Fallback.*/gi, "").replace(/_/g, " ").trim();
      if (all < 200 || used / all < 0.85 || !UNCHOSEN.test(plain)) return;
      const h = topHeading(p);
      return { saw: `${plain} sets ${Math.round((used / all) * 100)}% of the text, headings included.`, spots: h ? [spot(h)] : [] };
    },
  },
  {
    id: "cream-serif", group: "design", severity: 1, lesson: "defaults",
    title: "Cream page with a big serif headline",
    fix: "This became the second default once purple was mocked. Keep it only if it suits what you make.",
    look: ({ desktop: p }) => {
      const h = topHeading(p);
      const page = p.els.find((e) => e.w >= p.vw * 0.95 && e.h > 600 && e.bg[3] > 0.9)?.bg ?? h?.behind;
      if (!h || !page) return;
      const c = hsl(page);
      const cream = c.h >= 28 && c.h <= 62 && c.l > 0.9 && c.l < 0.99 && page[0] - page[2] >= 6;
      return cream && h.size >= 40 && /serif display|fraunces|playfair|instrument.serif|newsreader|cormorant|^lora|_lora|dm.serif|georgia|tiempos/i.test(h.family)
        ? { saw: `${h.family.replace(/_/g, " ").trim()} on ${hex(page)}.`, spots: [spot(h)] } : undefined;
    },
  },
  {
    id: "type-sizes", group: "design", severity: 1, lesson: "defaults",
    title: "Too many text sizes",
    fix: "Choose five or six sizes and use only those. Two weights are enough.",
    ok: "Text sizes come from a small set",
    look: ({ desktop: p }) => {
      const sizes = new Set(p.els.filter((e) => e.own).map((e) => Math.round(e.size)));
      return sizes.size >= 12 ? { saw: `${sizes.size} different sizes, from ${Math.min(...sizes)} to ${Math.max(...sizes)} pixels.` } : undefined;
    },
  },
  {
    id: "spacing-steps", group: "design", severity: 1, lesson: "defaults",
    title: "Spacing with no system",
    fix: "Use steps of 4 pixels: 4, 8, 12, 16, 24, 32, 48, 64. The same kind of thing gets the same space everywhere.",
    ok: "Spacing follows steady steps",
    look: ({ desktop: p }) => {
      const all = p.els.flatMap((e) => e.pads).filter((v) => v <= 200);
      const off = all.filter((v) => v > 12 ? v % 4 > 0.05 && v % 4 < 3.95 : v % 2 > 0.05 && v % 2 < 1.95);
      const distinct = new Set(off.map((v) => Math.round(v * 10) / 10));
      return all.length >= 40 && off.length / all.length > 0.3 && distinct.size >= 8
        ? { saw: `${Math.round((off.length / all.length) * 100)}% of paddings and gaps are odd values like ${[...distinct].slice(0, 4).join(", ")} pixels.` } : undefined;
    },
  },

  // What it says
  {
    id: "hype", group: "words", severity: 2, lesson: "copy",
    title: "Words that could sell anything",
    fix: "Say what it does, for whom, in words a customer would use. Test: if the sentence still works with a competitor's name in it, rewrite it.",
    ok: "The copy avoids stock hype words",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => HYPE.test(e.own));
      const words = [...new Set(hits.map((e) => e.own.match(HYPE)![0].toLowerCase()))];
      return hits.length ? { saw: `${list(words.map((w) => quote(w, 40)))} in ${n(hits.length, "place")}.`, spots: spots(hits), severity: hits.length > 2 ? 2 : 1 } : undefined;
    },
  },
  {
    id: "claims", group: "words", severity: 2, lesson: "copy",
    title: "A number nobody can check",
    fix: "If it is true, link to the proof or name a real customer. If the AI made it up, delete it today. False claims can break consumer law.",
    ok: "No unsupported user counts",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => CLAIM.test(e.own));
      return hits.length ? { saw: `${list(hits.map((e) => quote(e.own.match(CLAIM)![0], 50)), 3)}.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "filler", group: "words", severity: 3, lesson: "copy",
    title: "Placeholder text left in",
    fix: "Replace it with the real thing or remove the section.",
    ok: "No placeholder text",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => FILLER.test(e.own));
      return hits.length ? { saw: `${list([...new Set(hits.map((e) => quote(e.own.match(FILLER)![0], 40)))])}.`, spots: spots(hits), severity: hits.every((e) => /coming soon/i.test(e.own)) ? 1 : 3 } : undefined;
    },
  },
  {
    id: "dashes", group: "words", severity: 1, lesson: "copy",
    title: "Long dashes all over the text",
    fix: "One is fine. When most sentences have one, readers hear a chatbot. Use a full stop or a comma.",
    look: ({ desktop: p }) => {
      if (p.dashes < 6 || p.words / p.dashes > 110) return;
      return { saw: `${p.dashes} long dashes in ${p.words.toLocaleString("en-US")} words.`, spots: spots(p.els.filter((e) => e.own.includes("\u2014"))) };
    },
  },
  {
    id: "builder-badge", group: "words", severity: 2, lesson: "copy",
    title: "The builder's badge is still on",
    fix: "Turn it off in the builder's settings, or on a paid plan, before you show the site to customers.",
    ok: "No website builder badge",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.w < 420 && e.h < 90 && BUILDER.test(e.name || e.text || e.own)).slice(-1);
      return hits.length ? { saw: `${quote((hits[0].name || hits[0].text || hits[0].own).match(BUILDER)![0])}.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "default-title", group: "words", severity: 3, lesson: "copy",
    title: "The browser tab has a starter name",
    fix: "Give every page its own title: what the page is, then the product name. This is also the blue line people see in search results.",
    ok: "The page has its own title",
    look: ({ desktop: p }) => !p.title ? { saw: "The page has no title at all." } : DEFAULT_TITLE.test(p.title.trim()) ? { saw: `The title is ${quote(p.title)}.` } : undefined,
  },
  {
    id: "share-card", group: "words", severity: 1, lesson: "copy",
    title: "Links to this page look bare",
    fix: "Add a description of one or two sentences and an og:image of 1200 by 630, so a shared link shows what it is.",
    ok: "It has a description and a share picture",
    look: ({ desktop: p }) => {
      const missing = [!p.description && "a description", !p.ogImage && "a share picture"].filter(Boolean);
      return missing.length ? { saw: `The page has no ${missing.map((m) => String(m).replace(/^a /, "")).join(" and no ")}.` } : undefined;
    },
  },

  // Can people use it
  {
    id: "contrast", group: "use", severity: 3, lesson: "everyone",
    title: "Text that is too faint to read",
    fix: "Darken the text or lighten what is behind it until the contrast is at least 4.5 to 1, or 3 to 1 for large text.",
    ok: "Text we could measure has enough contrast",
    look: ({ desktop: p }) => {
      const pictures = p.els.filter((e) => /^(img|video|canvas|picture|iframe)$/.test(e.tag) && e.w > 40 && e.h > 40);
      const hits = p.els.flatMap((e) => {
        if (!e.behind || !/[\p{L}\p{N}]/u.test(e.own) || e.clipText || e.color[3] < 0.05 || e.hidden) return [];
        const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
        if (pictures.some((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h)) return [];
        const ratio = contrast(e.color, e.behind);
        const large = e.size >= 24 || (e.size >= 18.6 && e.weight >= 700);
        return ratio < (large ? 3 : 4.5) - 0.05 && ratio > 1.05 ? [{ e, ratio }] : [];
      }).sort((a, b) => a.ratio - b.ratio);
      if (!hits.length) return;
      const w = hits[0];
      return { saw: `${n(hits.length, "piece")} of text. The worst is ${quote(w.e.own, 40)} at ${w.ratio.toFixed(1)} to 1 (${hex(over(w.e.color, w.e.behind!))} on ${hex(w.e.behind!)}).`, spots: spots(hits.map((x) => x.e)), severity: hits.length > 3 || w.ratio < 3 ? 3 : 2 };
    },
  },
  {
    id: "phone-overflow", group: "use", severity: 3, lesson: "everyone",
    title: "The page is wider than a phone",
    fix: "Find the marked element and let it shrink: use max-width: 100%, let rows wrap, and put wide tables in their own scrolling box.",
    ok: "It fits a phone screen without sideways scrolling",
    look: ({ phone: p }) => {
      if (!p) return null;
      if (p.docW <= p.vw + 4) return;
      const wide = p.els.filter((e) => e.x + e.w > p.vw + 4 && e.x + e.w <= p.docW + 4 && e.x < p.vw).sort((a, b) => b.x + b.w - a.x - a.w || a.w * a.h - b.w * b.h);
      return { saw: `On a ${p.vw} pixel screen the page is ${p.docW} pixels wide, so it slides sideways.`, view: "phone", spots: wide.slice(0, 2).map((e) => ({ ...spot(e), w: Math.max(8, p.vw - e.x) })) };
    },
  },
  {
    id: "small-targets", group: "use", severity: 2, lesson: "everyone",
    title: "Buttons too small for a thumb",
    fix: "Make the tappable area at least 44 by 44 pixels. Add padding, the icon can stay the same size.",
    ok: "Buttons are big enough to tap",
    look: ({ phone: p }) => {
      if (!p) return null;
      const hits = p.els.filter((e) => (e.tag === "button" || (e.tag === "a" && !e.inText && e.href !== null)) && !e.hidden && (e.w < 24 || e.h < 24) && e.w > 3 && e.h > 3);
      return hits.length >= 3 ? { saw: `${n(hits.length, "button or link", "buttons and links")} under 24 pixels on a phone, the smallest ${Math.min(...hits.map((e) => Math.min(e.w, e.h)))} pixels.`, view: "phone", spots: spots(hits) } : undefined;
    },
  },
  {
    id: "tiny-text", group: "use", severity: 2, lesson: "everyone",
    title: "Tiny text on a phone",
    fix: "Use 16 pixels for reading text and never go under 12.",
    ok: "Text is a readable size on a phone",
    look: ({ phone: p }) => {
      if (!p) return null;
      const hits = p.els.filter((e) => e.own.length > 3 && e.size < 11.5 && !e.hidden);
      return hits.length >= 3 ? { saw: `${n(hits.length, "piece")} of text as small as ${Math.round(Math.min(...hits.map((e) => e.size)) * 10) / 10} pixels.`, view: "phone", spots: spots(hits) } : undefined;
    },
  },
  {
    id: "zoom", group: "use", severity: 2, lesson: "everyone",
    title: "The phone setup is wrong",
    fix: "Use exactly this tag: <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">.",
    ok: "People can zoom in",
    look: ({ desktop: p }) => p.viewport === null
      ? { saw: "There is no viewport tag, so phones show a shrunken desktop page." }
      : /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\s*(,|;|$)/i.test(p.viewport) ? { saw: "Pinch to zoom is switched off, which locks out people who need larger text." } : undefined,
  },
  {
    id: "alt", group: "use", severity: 2, lesson: "everyone",
    title: "Pictures with no description",
    fix: "Write what the picture shows in the alt text. If it is only decoration, set alt=\"\" so screen readers skip it.",
    ok: "Pictures have alt text",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.tag === "img" && e.alt === null && !e.hidden && e.w > 8);
      return hits.length ? { saw: `${n(hits.length, "picture has", "pictures have")} no alt text.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "names", group: "use", severity: 3, lesson: "everyone",
    title: "Controls with no name",
    fix: "Give each field a visible label, and each icon button an aria-label that says what it does. A placeholder is not a label.",
    ok: "Fields and buttons have names",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.name === "" && !e.hidden && (e.tag !== "a" || e.href !== null) && !(e.tag === "input" && /^(hidden|image)$/.test(e.src)));
      const kinds = [...new Set(hits.map((e) => (e.tag === "a" ? "link" : e.tag === "button" ? "button" : "field")))];
      return hits.length ? { saw: `A screen reader can't name ${n(hits.length, "control")} (${kinds.join(", ")}).`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "language", group: "use", severity: 1, lesson: "everyone",
    title: "The page doesn't say its language",
    fix: "Put the language on the html tag, like <html lang=\"en\">, so screen readers and translators get it right.",
    ok: "The page states its language",
    look: ({ desktop: p }) => (p.lang ? undefined : { saw: "The html tag has no lang." }),
  },
  {
    id: "dead-links", group: "use", severity: 3, lesson: "four-states",
    title: "Links that go nowhere",
    fix: "Point them at real pages or take them out. A dead link in the footer tells people the rest may be fake too.",
    ok: "Links have somewhere to go",
    look: ({ desktop: p }) => {
      const hits = p.els.filter((e) => e.tag === "a" && e.href !== null && /^(#|javascript:.*)?$/i.test(e.href.trim()) && !/top/i.test(e.name ?? ""));
      return hits.length ? { saw: `${n(hits.length, "link")} with no address behind ${hits.length === 1 ? "it" : "them"}${hits[0].name ? `, like ${quote(hits[0].name, 30)}` : ""}.`, spots: spots(hits), severity: hits.length > 2 ? 3 : 2 } : undefined;
    },
  },
  {
    id: "headline", group: "use", severity: 1, lesson: "everyone",
    title: "No main heading",
    fix: "Mark the headline as the page's one h1. Search engines and screen readers look for it.",
    ok: "There is a main heading",
    look: ({ desktop: p }) => {
      if (p.els.some((e) => e.tag === "h1")) return;
      const h = topHeading(p);
      return { saw: "No visible h1 on the page.", spots: h ? [spot(h)] : [] };
    },
  },

  // Does it hold up
  {
    id: "script-errors", group: "strength", severity: 3, lesson: "swallowed-errors",
    title: "The page throws errors",
    fix: "Open the browser console, reload, and fix the first red line. Later ones are often caused by it.",
    ok: "No script errors while loading",
    look: ({ errors }) => (errors.length ? { saw: `${n(errors.length, "error")} while loading. First: ${quote(errors[0], 110)}.` } : undefined),
  },
  {
    id: "failed-requests", group: "strength", severity: 2, lesson: "swallowed-errors",
    title: "Files or data that failed to load",
    fix: "Open the network tab, sort by status and fix each red row: a wrong path, a missing file, or an API that says no.",
    ok: "Everything the page asked for arrived",
    look: ({ requests, url }) => {
      const bad = requests.filter((r) => r.status >= 400 && !otherSite(r.url, url) && !/\/favicon\.ico$/.test(r.url));
      if (!bad.length) return;
      const name = (u: string) => new URL(u).pathname.split("/").pop() || "/";
      return { saw: `${n(bad.length, "request")} failed: ${list(bad.map((r) => `${name(r.url).slice(0, 40)} (${r.status})`), 3)}.`, severity: bad.some((r) => r.status >= 500) ? 3 : 2 };
    },
  },
  {
    id: "weight", group: "strength", severity: 2, lesson: "slow-phone",
    title: "Heavy to download",
    fix: "Start with the biggest files. Resize pictures to the size they are shown at, save them as WebP or AVIF, and load big libraries only where they are used.",
    ok: "The page is a reasonable size",
    look: ({ requests }) => {
      const total = requests.reduce((s, r) => s + r.bytes, 0);
      const js = requests.filter((r) => r.type === "script").reduce((s, r) => s + r.bytes, 0);
      if (total < 3_000_000 && js < 1_000_000) return;
      const mb = (b: number) => `${(b / 1_000_000).toFixed(1)} MB`;
      return { saw: `${mb(total)} in total, ${mb(js)} of it scripts.`, severity: total > 8_000_000 ? 3 : 2 };
    },
  },
  {
    id: "big-images", group: "strength", severity: 2, lesson: "slow-phone",
    title: "Pictures far bigger than shown",
    fix: "Serve each picture at about twice the size it is displayed. Most frameworks have an image component that does this.",
    ok: "Pictures are close to the size they are shown at",
    look: ({ desktop: p, requests }) => {
      const bytes = new Map(requests.map((r) => [r.url.slice(0, 500), r.bytes]));
      const hits = p.els.filter((e) => e.tag === "img" && e.natural > e.w * 3 && (bytes.get(e.src) ?? 0) > 200_000);
      return hits.length ? { saw: `${n(hits.length, "picture")}. The first is ${hits[0].natural} pixels wide and shown at ${hits[0].w}.`, spots: spots(hits) } : undefined;
    },
  },
  {
    id: "missing-page", group: "strength", severity: 1, lesson: "four-states",
    title: "Made-up addresses count as real pages",
    fix: "Return a 404 status with a helpful page. With a single page app, set this up in the host's settings or the router.",
    ok: "Wrong addresses give a proper “not found”",
    look: ({ missingPage }) => missingPage === null ? null : missingPage < 300 ? { saw: `We opened an address that can't exist and the site answered ${missingPage}, meaning fine.` } : undefined,
  },

  // Is it safe
  {
    id: "secret-keys", group: "security", severity: 3, lesson: "secrets",
    title: "A private key is in the public code",
    fix: "Treat it as stolen. Create a new key and revoke this one now, then move the call that needs it to your server. Deleting it from the code is not enough.",
    ok: "No private keys in the scripts we read",
    look: ({ secrets }) => (secrets.length ? { saw: `Something shaped like this is sent to every visitor: ${list(secrets)}. We don't show or keep it.` } : undefined),
  },
  {
    id: "supabase-rls", group: "security", severity: 2, lesson: "open-database",
    title: "The browser talks to Supabase directly",
    fix: "That is a normal setup, but it means row level security is the only lock on your data. Check that it is on for every table and that each policy compares the row's owner with auth.uid().",
    look: ({ supabase }) => (supabase ? { saw: "The project address is in the page's code, as designed. We did not touch the database, so check the rules yourself." } : undefined),
  },
  {
    id: "https", group: "security", severity: 3, lesson: "ship-check",
    title: "The connection isn't encrypted",
    fix: "Turn on HTTPS at your host, which is free almost everywhere, and redirect http to it.",
    ok: "The connection is encrypted",
    look: ({ url }) => (url.startsWith("https:") ? undefined : { saw: "The site opened over plain http, so anyone on the same network can read or change it." }),
  },
  {
    id: "headers", group: "security", severity: 1, lesson: "text-becomes-code",
    title: "Browser protections are switched off",
    fix: "Add these headers in your host's config. Start the content security policy in report-only mode so it can't break the site.",
    ok: "The main security headers are set",
    look: ({ headers: h, url }) => {
      const csp = h["content-security-policy"] ?? "";
      const missing = [
        !csp && "Content-Security-Policy",
        url.startsWith("https:") && !h["strict-transport-security"] && "Strict-Transport-Security",
        !h["x-content-type-options"] && "X-Content-Type-Options",
        !h["x-frame-options"] && !/frame-ancestors/.test(csp) && "X-Frame-Options",
      ].filter(Boolean) as string[];
      return missing.length ? { saw: `Missing: ${missing.join(", ")}.` } : undefined;
    },
  },
  {
    id: "cookies", group: "security", severity: 2, lesson: "who-is-asking",
    title: "A login cookie that scripts can read",
    fix: "Set HttpOnly, Secure and SameSite=Lax on session cookies, so a script that sneaks in can't steal the login.",
    look: ({ cookies }) => {
      const hits = cookies.filter((c) => /sess|auth|token|jwt|sid$/i.test(c.name) && !/csrf|xsrf/i.test(c.name) && (!c.httpOnly || !c.secure));
      return hits.length ? { saw: `${list(hits.map((c) => c.name.slice(0, 40)))} ${hits.length === 1 ? "is" : "are"} missing HttpOnly or Secure.` } : undefined;
    },
  },
];

const ORDER = { security: 0, strength: 1, use: 2, design: 3, words: 4 };

export function judge(v: Visit): { findings: Finding[]; passed: string[] } {
  const findings: Finding[] = [];
  const passed: string[] = [];
  for (const { look, ok, ...rule } of RULES) {
    const hit = look(v);
    if (hit) findings.push({ ...rule, severity: hit.severity ?? rule.severity, saw: hit.saw, view: hit.view ?? "desktop", spots: hit.spots ?? [] });
    else if (hit === undefined && ok) passed.push(ok);
  }
  // One violet finding is enough.
  const gradient = findings.some((f) => f.id === "violet-gradient");
  const out = gradient ? findings.filter((f) => f.id !== "violet-button") : findings;
  out.sort((a, b) => b.severity - a.severity || ORDER[a.group] - ORDER[b.group]);
  return { findings: out, passed };
}

