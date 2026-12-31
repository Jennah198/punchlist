export type Rgba = [number, number, number, number];
export type View = "desktop" | "phone";
export type Group = "design" | "words" | "use" | "strength" | "security";
export type Severity = 1 | 2 | 3;

/** A rectangle on a screenshot, in that screenshot's own pixels. */
export type Spot = { x: number; y: number; w: number; h: number };

export type Finding = {
  id: string;
  group: Group;
  severity: Severity;
  title: string;
  /** What was seen on this page, with its own numbers and words. */
  saw: string;
  fix: string;
  view: View;
  spots: Spot[];
  /** Slug of the lesson that explains it. */
  lesson?: string;
};

export type Shot = { src: string; width: number; height: number; cut: boolean };

export type Report = {
  url: string;
  title: string;
  checkedAt: string;
  shots: Partial<Record<View, Shot>>;
  findings: Finding[];
  /** One line for each check that ran and found nothing. */
  passed: string[];
  notes: string[];
};

/** One visible element, as measured in the page. Positions are from the top left of the document. */
export type El = {
  i: number;
  parent: number;
  tag: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Text directly inside this element, not in its children. */
  own: string;
  /** All text inside, only kept for short things like buttons, links and headings. */
  text: string;
  size: number;
  weight: number;
  family: string;
  color: Rgba;
  bg: Rgba;
  /** The solid colour behind the text, or null when it can't be known (an image, a gradient). */
  behind: Rgba | null;
  grad: Rgba[];
  clipText: boolean;
  radius: number;
  glow: { color: Rgba; blur: number }[];
  spacing: number;
  upper: boolean;
  align: string;
  blur: boolean;
  loop: string;
  pads: number[];
  stripe: Rgba | null;
  bordered: boolean;
  inNav: boolean;
  inText: boolean;
  /** For links, buttons and fields: the name a screen reader would say. */
  name: string | null;
  href: string | null;
  /** For images: the alt text, null when the attribute is missing. */
  alt: string | null;
  hidden: boolean;
  src: string;
  natural: number;
};

export type PageData = {
  vw: number;
  docW: number;
  docH: number;
  title: string;
  lang: string;
  description: string;
  ogImage: boolean;
  viewport: string | null;
  words: number;
  dashes: number;
  els: El[];
  cut: boolean;
};

export type Req = { url: string; type: string; status: number; bytes: number };

export type Visit = {
  url: string;
  desktop: PageData;
  phone: PageData | null;
  headers: Record<string, string>;
  cookies: { name: string; secure: boolean; httpOnly: boolean }[];
  requests: Req[];
  errors: string[];
  secrets: string[];
  supabase: boolean;
  /** Status the site gives for an address that doesn't exist; null when that check didn't run. */
  missingPage: number | null;
};
