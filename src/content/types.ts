export const TRACKS = {
  security: { name: "Security", line: "Who can get in, and what they can do once inside" },
  strange: { name: "Acting strange and crashing", line: "Why it works for you and breaks for them" },
  data: { name: "Database", line: "Decisions that are cheap today and painful later" },
  shape: { name: "Code and architecture", line: "Keeping it small enough to understand" },
  testing: { name: "Testing", line: "Finding the bug before a customer does" },
  running: { name: "Putting it live", line: "Shipping, watching and undoing" },
  screen: { name: "The interface", line: "Why it looks generated, and who can't use it" },
} as const;
export type Track = keyof typeof TRACKS;

export type Lesson = {
  slug: string;
  track: Track;
  title: string;
  /** One sentence for lists. */
  short: string;
  /** Why the demo looks fine. */
  demo: string;
  /** What happens with real people. */
  breaks: string;
  /** What an experienced person does. */
  senior: string[];
  code?: { bad: string; good: string; note?: string };
  /** How to find out if your app has this problem. */
  test: string[];
  /** Paste this to a coding agent. */
  prompt: string;
  /** The line on the before-you-ship list. */
  check: string;
  /** Ids from sources.ts. */
  sources?: string[];
};
