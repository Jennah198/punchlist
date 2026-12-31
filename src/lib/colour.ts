import type { Rgba } from "./types";

export function hsl([r, g, b]: Rgba | [number, number, number]): { h: number; s: number; l: number } {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: h * 60, s, l };
}

/** The indigo to violet band that AI tools reach for by default. */
export function isViolet(c: Rgba | [number, number, number]): boolean {
  const { h, s, l } = hsl(c);
  return h >= 238 && h <= 300 && s >= 0.35 && l >= 0.25 && l <= 0.82;
}

export function isVivid(c: Rgba): boolean {
  const { s, l } = hsl(c);
  return s >= 0.4 && l > 0.2 && l < 0.85;
}

/** Smallest distance between two hues, in degrees. */
export function hueGap(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function light(v: number): number {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance([r, g, b]: Rgba): number {
  return 0.2126 * light(r) + 0.7152 * light(g) + 0.0722 * light(b);
}

export function over(top: Rgba, under: Rgba): Rgba {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1) as Rgba;
}

/** WCAG contrast ratio, from 1 to 21. */
export function contrast(text: Rgba, behind: Rgba): number {
  const a = luminance(over(text, behind)), b = luminance(behind);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function hex([r, g, b]: Rgba): string {
  return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}
