export const REPO = "https://github.com/Jennah198/punchlist";
export const SITE = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
export const PAGES = [
  { href: "/check", name: "Check a site" },
  { href: "/learn", name: "Learn" },
  { href: "/prompts", name: "Prompts" },
  { href: "/ship", name: "Ship list" },
];
