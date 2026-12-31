import type { El, PageData, Rgba } from "../types";

/**
 * Runs inside the visited page and only reads from it. It must stay self-contained: puppeteer sends
 * its source text to the page, so nothing from this file's scope exists there.
 */
export function collect(maxEls: number): PageData {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const seen = new Map<string, Rgba>();
  // The canvas turns any CSS colour (oklch, lab, color-mix results) into plain rgba.
  const rgba = (css: string): Rgba => {
    const known = seen.get(css);
    if (known) return known;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const out: Rgba = [d[0], d[1], d[2], d[3] / 255];
    seen.set(css, out);
    return out;
  };
  const colourRe = /(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^()]*\)/g;
  const px = (v: string) => parseFloat(v) || 0;
  const clean = (s: string | null | undefined, n: number) => (s || "").replace(/\s+/g, " ").trim().slice(0, n);

  const nameOf = (el: Element): string => {
    const by = el.getAttribute("aria-labelledby");
    const labelled = by ? by.split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ") : "";
    const inner = Array.from(el.querySelectorAll("img[alt],svg title,[aria-label]"))
      .map((n) => n.getAttribute("alt") || n.getAttribute("aria-label") || n.textContent || "").join(" ");
    const labels = Array.from((el as HTMLInputElement).labels || []).map((l) => l.textContent || "").join(" ");
    const value = /^(submit|button|reset)$/.test((el as HTMLInputElement).type || "") ? el.getAttribute("value") || (el as HTMLInputElement).type : "";
    return clean([el.getAttribute("aria-label"), el.tagName === "INPUT" ? value : "", labelled, labels, el.getAttribute("title"), el.textContent, inner].join(" "), 80);
  };

  const els: El[] = [];
  const index = new Map<Element, number>();
  const all = document.body ? Array.from(document.body.querySelectorAll("*")) : [];
  let cut = false;

  for (const el of all) {
    if (els.length >= maxEls) { cut = true; break; }
    const tag = el.tagName.toLowerCase();
    if (/^(script|style|noscript|template|br|wbr|option|source|track|path|g|circle|rect|line|polyline|polygon|ellipse|defs|use|title)$/.test(tag)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const s = getComputedStyle(el);
    if (s.visibility !== "visible" || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;

    let p: Element | null = el.parentElement;
    while (p && !index.has(p)) p = p.parentElement;

    let behind: Rgba | null = null;
    let own = "";
    for (const n of Array.from(el.childNodes)) if (n.nodeType === 3) own += n.textContent + " ";
    own = clean(own, 200);
    if (own) {
      let at: Element | null = el;
      const stack: Rgba[] = [];
      while (at) {
        const cs = getComputedStyle(at);
        if (cs.backgroundImage !== "none" || Number(cs.opacity) < 1 || cs.mixBlendMode !== "normal" || cs.filter !== "none") break;
        const c = rgba(cs.backgroundColor);
        if (c[3] > 0) stack.push(c);
        if (c[3] >= 0.999) break;
        at = at.parentElement;
      }
      const solid = stack.length && stack[stack.length - 1][3] >= 0.999;
      if (!at && !solid) stack.push([255, 255, 255, 1]);
      if (solid || !at) {
        behind = stack[stack.length - 1];
        for (let k = stack.length - 2; k >= 0; k--) {
          const t = stack[k], u = behind as Rgba;
          behind = [t[0] * t[3] + u[0] * (1 - t[3]), t[1] * t[3] + u[1] * (1 - t[3]), t[2] * t[3] + u[2] * (1 - t[3]), 1];
        }
      }
    }

    const shadows = s.boxShadow === "none" ? [] : s.boxShadow.split(/,(?![^(]*\))/).map((part) => {
      const col = part.match(colourRe);
      const nums = part.replace(colourRe, "").match(/-?[\d.]+px/g) || [];
      return { color: rgba(col ? col[0] : "transparent"), blur: px(nums[2] || "0") };
    });
    const looping = s.animationIterationCount.includes("infinite") && s.animationName !== "none";
    const interactive = /^(a|button|input|select|textarea)$/.test(tag) || el.getAttribute("role") === "button";
    const left = px(s.borderLeftWidth);
    const wrap = clean(s.fontFamily.split(",")[0].replace(/["']/g, ""), 60);

    index.set(el, els.length);
    els.push({
      i: els.length,
      parent: p ? index.get(p)! : -1,
      tag,
      x: Math.round(r.left + scrollX),
      y: Math.round(r.top + scrollY),
      w: Math.round(r.width),
      h: Math.round(r.height),
      own,
      text: interactive || /^(h[1-6]|li|label|span|div|p)$/.test(tag) ? clean(el.textContent, 200) : "",
      size: px(s.fontSize),
      weight: Number(s.fontWeight) || 400,
      family: wrap,
      color: rgba(s.color),
      bg: rgba(s.backgroundColor),
      behind,
      grad: s.backgroundImage.includes("gradient") ? (s.backgroundImage.match(colourRe) || []).slice(0, 8).map(rgba) : [],
      clipText: s.backgroundClip === "text" || s.getPropertyValue("-webkit-background-clip") === "text",
      radius: Math.min(px(s.borderTopLeftRadius) * (s.borderTopLeftRadius.includes("%") ? r.width / 100 : 1), 9999),
      glow: shadows,
      spacing: px(s.letterSpacing),
      upper: s.textTransform === "uppercase",
      align: s.textAlign,
      blur: (s.backdropFilter || "").includes("blur"),
      loop: looping ? clean(s.animationName, 60) : "",
      pads: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft, s.rowGap, s.columnGap].map(px).filter((v) => v > 0),
      stripe: left >= 3 && s.borderLeftStyle === "solid" && px(s.borderRightWidth) <= 1 && px(s.borderTopWidth) <= 1 ? rgba(s.borderLeftColor) : null,
      bordered: left > 0 && s.borderLeftStyle !== "none",
      inNav: !!el.closest("nav,header,footer"),
      inText: tag === "a" && !!el.closest("p,li,td,dd,blockquote,figcaption"),
      name: interactive ? nameOf(el) : null,
      href: tag === "a" ? el.getAttribute("href") : null,
      alt: tag === "img" ? el.getAttribute("alt") : null,
      hidden: !!el.closest('[aria-hidden="true"],[role="presentation"],[role="none"]'),
      src: tag === "img" ? (el as HTMLImageElement).currentSrc.slice(0, 500) : tag === "input" ? (el as HTMLInputElement).type : "",
      natural: tag === "img" ? (el as HTMLImageElement).naturalWidth : 0,
    });
  }

  const body = document.body ? document.body.innerText : "";
  const root = document.documentElement;
  const meta = (q: string) => document.querySelector(q)?.getAttribute("content") ?? null;
  return {
    vw: root.clientWidth,
    docW: root.scrollWidth,
    docH: Math.max(root.scrollHeight, document.body ? document.body.scrollHeight : 0),
    title: clean(document.title, 200),
    lang: root.getAttribute("lang") || "",
    description: clean(meta('meta[name="description"]'), 300),
    ogImage: !!meta('meta[property="og:image"]'),
    viewport: meta('meta[name="viewport"]'),
    words: (body.match(/\S+/g) || []).length,
    dashes: (body.match(/\u2014/g) || []).length,
    els,
    cut,
  };
}
