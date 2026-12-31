import { hsl, isViolet } from "./colour";
import type { Finding, Rgba, Spot } from "./types";

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };

const CELL = 8;

/**
 * What can be told from a picture alone, with no AI. That is only colour and balance: a picture has no
 * fonts, words or code to measure. `scale` turns the small working copy back into real pixels.
 */
export function readPixels({ data, width, height }: Pixels, scale: number): { findings: Finding[]; passed: string[] } {
  const findings: Finding[] = [];
  const passed: string[] = [];
  const at = (x: number, y: number): Rgba => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2], 1];
  };

  // Violet, grouped into touching areas on a coarse grid.
  const cols = Math.ceil(width / CELL), rows = Math.ceil(height / CELL);
  const violet = new Uint8Array(cols * rows);
  const hues = new Array<number>(12).fill(0);
  let vivid = 0;
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    let hits = 0, seen = 0;
    for (let y = cy * CELL; y < Math.min(height, (cy + 1) * CELL); y += 2) for (let x = cx * CELL; x < Math.min(width, (cx + 1) * CELL); x += 2) {
      const c = at(x, y);
      seen++;
      if (isViolet(c)) hits++;
      const { h, s, l } = hsl(c);
      if (s > 0.45 && l > 0.25 && l < 0.8) { hues[Math.floor(h / 30) % 12]++; vivid++; }
    }
    if (hits / seen > 0.5) violet[cy * cols + cx] = 1;
  }
  const areas: (Spot & { cells: number; spread: number })[] = [];
  const done = new Uint8Array(cols * rows);
  for (let start = 0; start < violet.length; start++) {
    if (!violet[start] || done[start]) continue;
    const stack = [start], found: number[] = [];
    done[start] = 1;
    while (stack.length) {
      const c = stack.pop()!;
      found.push(c);
      const x = c % cols;
      for (const next of [x > 0 ? c - 1 : -1, x < cols - 1 ? c + 1 : -1, c - cols, c + cols]) {
        if (next >= 0 && next < violet.length && violet[next] && !done[next]) { done[next] = 1; stack.push(next); }
      }
    }
    if (found.length < 4) continue;
    const xs = found.map((c) => c % cols), ys = found.map((c) => Math.floor(c / cols));
    const x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs) + 1, y1 = Math.max(...ys) + 1;
    const tones = found.map((c) => hsl(at(Math.min(width - 1, (c % cols) * CELL + 4), Math.min(height - 1, Math.floor(c / cols) * CELL + 4))).h).sort((a, b) => a - b);
    areas.push({
      x: Math.round(x0 * CELL * scale), y: Math.round(y0 * CELL * scale),
      w: Math.round(Math.min(width, x1 * CELL) * scale - x0 * CELL * scale), h: Math.round(Math.min(height, y1 * CELL) * scale - y0 * CELL * scale),
      cells: found.length, spread: tones[Math.floor(tones.length * 0.9)] - tones[Math.floor(tones.length * 0.1)],
    });
  }
  areas.sort((a, b) => b.cells - a.cells);
  const share = areas.reduce((s, a) => s + a.cells, 0) / violet.length;
  const fades = areas.filter((a) => a.spread >= 10);
  if (areas.length && (share > 0.01 || areas[0].cells >= 12)) {
    const chosen = fades.length ? fades : areas;
    findings.push({
      id: "violet-gradient", group: "design", severity: fades.length ? 3 : 1, view: "desktop", lesson: "defaults",
      title: fades.length ? "Indigo to violet gradient" : "The default violet",
      saw: `Violet covers ${share < 0.01 ? "under 1" : Math.round(share * 100)}% of the picture, in ${areas.length} ${areas.length === 1 ? "area" : "areas"}${fades.length ? ", and it shifts from one hue to another" : ""}.`,
      fix: "Pick one colour that comes from what the product is about and use it only for the main action. Keep violet only if it is your brand.",
      spots: chosen.slice(0, 5).map(({ x, y, w, h }) => ({ x, y, w, h })),
    });
  } else passed.push("No large violet areas");

  const families = hues.filter((v) => v > (cols * rows * 16) * 0.004).length;
  if (families >= 6 && vivid > cols * rows * 16 * 0.05) {
    findings.push({
      id: "many-colours", group: "design", severity: 1, view: "desktop", lesson: "defaults", spots: [],
      title: "Many strong colours at once",
      saw: `${families} different colour families are competing. Photos count too, so ignore this if the page has many.`,
      fix: "Keep one accent colour. Give other colours only to things with a meaning, like an error.",
    });
  } else passed.push("Strong colours are used sparingly");

  // Is the first screen balanced around the middle? Look at where the ink starts and ends in each row.
  const top = Math.min(height, Math.round(width * 0.62));
  let used = 0, middle = 0;
  const from = Math.round(top * 0.14);
  for (let y = from; y < top; y += 2) {
    const base = at(1, y);
    const ink = (x: number) => { const c = at(x, y); return Math.abs(c[0] - base[0]) + Math.abs(c[1] - base[1]) + Math.abs(c[2] - base[2]) > 90; };
    let a = 2, b = width - 3;
    while (a < width && !ink(a)) a++;
    if (a >= width - 3) continue;
    while (b > a && !ink(b)) b--;
    if (b - a > width * 0.94 || b - a < width * 0.04) continue;
    used++;
    if (Math.abs((a + b) / 2 - width / 2) < width * 0.02) middle++;
  }
  // Phone screens are one column, so being centred says nothing there.
  if (width * scale >= 700) {
    if (used > (top - from) / 2 * 0.2 && middle / used > 0.85) {
      findings.push({
        id: "all-centred", group: "design", severity: 1, view: "desktop", lesson: "defaults",
        title: "The first screen is centred",
        saw: "Nearly every line at the top is balanced around the middle of the page.",
        fix: "Line text up on the left and let the product itself take up the other side.",
        spots: [{ x: Math.round(width * 0.15 * scale), y: Math.round(from * scale), w: Math.round(width * 0.7 * scale), h: Math.round((top - from) * scale) }],
      });
    } else if (used) passed.push("The first screen isn't stacked down the middle");
  }
  return { findings, passed };
}
