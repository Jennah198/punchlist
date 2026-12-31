import { describe, expect, it } from "vitest";
import { readPixels, type Pixels } from "@/lib/pixels";
import { claudeSize, readPasted } from "@/lib/review";
import type { Finding } from "@/lib/types";
import { fixPrompt, verdict } from "@/lib/words";

function paint(width: number, height: number, at: (x: number, y: number) => [number, number, number]): Pixels {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set([...at(x, y), 255], (y * width + x) * 4);
  return { data, width, height };
}

describe("a picture without AI", () => {
  it("finds a violet gradient where it is, in real pixels", () => {
    // Indigo #6366f1 to violet #a855f7, in a box from 160,80 to 320,160 of a picture shown at a third of its size.
    const p = paint(480, 300, (x, y) => (x >= 160 && x < 320 && y >= 80 && y < 160 ? [99 + (69 * (x - 160)) / 160, 102 - (17 * (x - 160)) / 160, 243] : [250, 250, 250]));
    const f = readPixels(p, 3).findings.find((v) => v.id === "violet-gradient")!;
    expect(f.severity).toBe(3);
    expect(f.spots[0]).toEqual({ x: 480, y: 240, w: 480, h: 240 });
  });

  it("notices a centred first screen but not a left aligned one", () => {
    const line = (y: number) => y % 24 < 10;
    const centred = paint(480, 300, (x, y) => (line(y) && Math.abs(x - 240) < 60 + (y % 5) * 10 ? [20, 20, 20] : [255, 255, 255]));
    const left = paint(480, 300, (x, y) => (line(y) && x > 30 && x < 200 ? [20, 20, 20] : [255, 255, 255]));
    expect(readPixels(centred, 3).findings.map((f) => f.id)).toEqual(["all-centred"]);
    expect(readPixels(left, 3).findings).toEqual([]);
    expect(readPixels(centred, 0.8).findings, "a phone screenshot").toEqual([]);
  });
});

describe("answers from an AI", () => {
  const size = { width: 2000, height: 1000 };
  const item = { title: "Faint text", saw: "Grey on white", fix: "Darken it", severity: 2, box: [100, 200, 300, 400] };

  it("places boxes on the picture, whatever is written around the JSON", () => {
    const [f] = readPasted("Sure! ```json\n" + JSON.stringify({ findings: [item] }) + "\n```", size);
    expect(f.spots).toEqual([{ x: 400, y: 100, w: 400, h: 200 }]);
  });

  it("survives bad boxes and odd numbers, and refuses nonsense", () => {
    const got = readPasted(JSON.stringify({ findings: [{ ...item, box: [], severity: 99 }, { ...item, box: [900, 900, 5000, 5000] }, { ...item, box: [300, 400, 100, 200] }] }), size);
    expect(got.map((f) => f.spots)).toEqual([[], [{ x: 1800, y: 900, w: 200, h: 100 }], [{ x: 400, y: 100, w: 400, h: 200 }]]);
    expect(got[0].severity).toBe(3);
    expect(() => readPasted("I can't see the picture", size)).toThrow("JSON");
    expect(() => readPasted('{"findings":"none"}', size)).toThrow("expected form");
  });

  it("sends Claude a size it won't shrink", () => {
    for (const [width, height] of [[1280, 6000], [1920, 1080], [390, 844], [5000, 300]]) {
      const s = claudeSize({ width, height });
      expect(Math.ceil(s.width / 28) * Math.ceil(s.height / 28)).toBeLessThanOrEqual(4784);
      expect(Math.max(s.width, s.height)).toBeLessThanOrEqual(2576);
      expect(s.width / s.height / (width / height)).toBeCloseTo(1, 1);
    }
    expect(claudeSize({ width: 1280, height: 800 })).toEqual({ width: 1280, height: 800 });
  });
});

describe("the summary", () => {
  const f = (id: string, severity: Finding["severity"], group: Finding["group"] = "design"): Finding => ({ id, severity, group, title: id, saw: "s", fix: "x", view: "desktop", spots: [] });
  it("judges looks only by looks, and numbers the prompt", () => {
    expect(verdict([f("a", 3, "security"), f("b", 3, "use")])).toBe("Nothing here gives it away");
    expect(verdict([f("a", 3), f("b", 3), f("c", 3), f("d", 3)])).toBe("This reads as generated");
    expect(fixPrompt([f("a", 3), f("b", 1)], "x.com")).toMatch(/1\. \[Fix first\] a[\s\S]*2\. \[Small\] b/);
  });
});
