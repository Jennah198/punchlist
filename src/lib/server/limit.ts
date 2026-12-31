/**
 * Opening a browser is expensive, so each visitor gets a few checks and the server runs only a few at
 * once. This lives in memory, so every server instance counts for itself. Put your host's firewall
 * limits in front of it if the site gets busy.
 */
export function createLimit({ perVisitor, windowMs, atOnce }: { perVisitor: number; windowMs: number; atOnce: number }) {
  const seen = new Map<string, number[]>();
  let running = 0;
  return {
    /** Returns a function to call when done, or the number of seconds to wait. */
    enter(who: string, now = Date.now()): (() => void) | number {
      for (const [key, times] of seen) if (times[times.length - 1] <= now - windowMs) seen.delete(key);
      const recent = (seen.get(who) ?? []).filter((t) => t > now - windowMs);
      if (recent.length >= perVisitor) return Math.ceil((recent[0] + windowMs - now) / 1000);
      if (running >= atOnce) return 15;
      recent.push(now);
      seen.set(who, recent);
      running++;
      let open = true;
      return () => {
        if (open) { open = false; running--; }
      };
    },
  };
}
