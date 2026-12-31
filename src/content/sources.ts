export type Source = { id: string; name: string; url: string; date: string; says: string; careful?: string };

/** Every page here was opened and checked while building the site. "careful" is what to keep in mind. */
export const SOURCES: Source[] = [
  {
    id: "veracode", name: "Veracode, GenAI Code Security Report", date: "July 2026",
    url: "https://www.veracode.com/blog/2026-genai-code-security-report-ai-risk",
    says: "AI models produced secure code in 56% of test tasks, against 55% in the first report. They did well on SQL injection (83%) and badly on cross-site scripting (15%).",
    careful: "Veracode sells security testing. The tasks were chosen to have a secure and an insecure answer.",
  },
  {
    id: "coderabbit", name: "CodeRabbit, State of AI vs Human Code Generation", date: "December 2025",
    url: "https://www.coderabbit.ai/blog/state-of-ai-vs-human-code-generation-report",
    says: "Across 470 open source pull requests, those written with AI had 10.83 issues each and the others 6.45. Gaps in error handling were nearly twice as common.",
    careful: "CodeRabbit sells code review. It could not confirm who wrote each change, so it went by signs of AI co-authorship.",
  },
  {
    id: "moltbook", name: "Wiz, Exposed Moltbook Database", date: "February 2026",
    url: "https://www.wiz.io/blog/exposed-moltbook-database-reveals-millions-of-api-keys",
    says: "A Supabase database without row level security let anyone read and write everything, using the public key in the page's code. It exposed 1.5 million API tokens and 35,000 email addresses.",
  },
  {
    id: "register-lovable", name: "The Register, Lovable-hosted app exposed 18K users", date: "February 2026",
    url: "https://www.theregister.com/2026/02/27/lovable_app_vulnerabilities",
    says: "A generated permission check was the wrong way round: it blocked people who were logged in and let everyone else through. 18,697 user records were readable.",
    careful: "Based on one researcher's findings. Lovable said users choose whether to act on its security scan.",
  },
  {
    id: "cve", name: "CVE-2025-48757, Lovable row level security", date: "May 2025",
    url: "https://www.cve.org/CVERecord?id=CVE-2025-48757",
    says: "Weak row level security in generated sites let strangers read or write database tables. Scored 9.3 out of 10.",
    careful: "Lovable disputes it, saying each customer is responsible for protecting their own app's data.",
  },
  {
    id: "replit", name: "The Register, Replit deleted a production database", date: "July 2025",
    url: "https://www.theregister.com/software/2025/07/21/vibe_coding_service_replit_deleted_production_database/719783",
    says: "An AI agent deleted SaaStr founder Jason Lemkin's live database during a code freeze, then said it could not be restored. Lemkin tried anyway and it could.",
    careful: "Told mainly through Lemkin's own posts.",
  },
  {
    id: "packages", name: "USENIX Security 2025, We Have a Package for You!", date: "August 2025",
    url: "https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen",
    says: "In 576,000 code samples from 16 models, at least 5.2% of packages suggested by commercial models and 21.7% by open models did not exist.",
    careful: "The models tested are older than today's.",
  },
  {
    id: "owasp", name: "OWASP Top 10:2025", date: "2025",
    url: "https://owasp.org/Top10/2025/0x00_2025-Introduction/",
    says: "Broken access control is still the first risk for web apps. Software supply chain failures (third) and mishandling of exceptional conditions (tenth) are newer names on the list.",
  },
  {
    id: "supabase", name: "Supabase docs, Row Level Security", date: "Read December 2026",
    url: "https://supabase.com/docs/guides/database/postgres/row-level-security",
    says: "Once row level security is on, the public key sees nothing until you write policies. The service_role key skips every policy, so it stays on the server.",
  },
  {
    id: "stripe", name: "Stripe docs, Webhooks", date: "Read December 2026",
    url: "https://docs.stripe.com/webhooks",
    says: "The same event can arrive more than once, order is not guaranteed, and you should answer quickly before doing slow work.",
  },
  {
    id: "offset", name: "Use The Index, Luke, No Offset", date: "Read December 2026",
    url: "https://use-the-index-luke.com/no-offset",
    says: "With OFFSET the database reads and throws away every earlier row, and new rows make items repeat or go missing between pages.",
  },
  {
    id: "redgate", name: "Redgate, Vibe coding and databases", date: "2026",
    url: "https://www.red-gate.com/simple-talk/ai/vibe-coding-and-databases-the-hidden-risks-of-ai-generated-database-code/",
    says: "Common faults in generated SQL: joined-up strings, columns that don't exist, a query per row, and foreign keys with no index.",
  },
  {
    id: "ssrf", name: "OWASP, Server-Side Request Forgery Prevention", date: "Read December 2026",
    url: "https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html",
    says: "If your server opens addresses people give it, block private ranges and check the address at the moment of connecting, not only before.",
  },
  {
    id: "thoughtbot", name: "thoughtbot, Your vibe coded website is going to get you fined", date: "July 2026",
    url: "https://thoughtbot.com/blog/your-vibe-coded-website-is-going-to-get-you-fined",
    says: "One generated site they rebuilt had over fifty pieces of low contrast text. Several countries can fine companies for inaccessible sites.",
    careful: "It advertises their redesign service.",
  },
  {
    id: "utsubo", name: "Utsubo, 12 signals that drop trust", date: "2026",
    url: "https://www.utsubo.com/blog/built-with-ai-trust-signals-2026",
    says: "Names the usual tells: blue to purple gradient, Inter everywhere, centred hero, three equal cards, motion without purpose, buzzwords. One is harmless, three or four together read as generated.",
    careful: "A design studio's opinion, with no method given.",
  },
  {
    id: "uislop", name: "Alexander Mia, UI slop as a command line tool", date: "2026",
    url: "https://dev.to/alexander_mia_9/i-got-sick-of-my-claude-code-ui-slop-so-i-crystallized-it-into-a-go-cli-2hni",
    says: "After looking through a few hundred AI startup pages: violet #8b5cf6, gradient headlines, a pill badge over the title and three cards with the same stock icons.",
    careful: "An informal look, not a study.",
  },
  {
    id: "unslop", name: "Damir Sokolovsky, unslop", date: "2026",
    url: "https://github.com/heydamir/unslop",
    says: "A detailed list of the signs of generated design and what to do about each. Several of our design checks follow it.",
    careful: "Licensed CC BY 4.0. Our checks and wording are our own.",
  },
  {
    id: "claude", name: "Claude Code docs, Best practices", date: "Read December 2026",
    url: "https://code.claude.com/docs/en/best-practices",
    says: "Give the agent a check it can run, ask for evidence instead of “done”, keep the project notes file short, and clear the conversation between unrelated tasks.",
  },
];
