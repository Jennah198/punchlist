export type Skill = { name: string; repo: string; path: string; group: "Plan and think" | "Build it right" | "Make it look designed" | "Check and secure"; what: string; use: string };

/** Each folder was confirmed to exist in its repository on 31 December 2026. */
export const SKILLS_CHECKED = "31 December 2026";
export const SKILLS: Skill[] = [
  { name: "brainstorming", repo: "obra/superpowers", path: "skills/brainstorming", group: "Plan and think", what: "Turns a rough idea into a design by asking questions before any code.", use: "At the start of each feature." },
  { name: "grill-me", repo: "mattpocock/skills", path: "skills/productivity/grill-me", group: "Plan and think", what: "Questions your plan hard until the weak spots show.", use: "When you feel too sure." },
  { name: "writing-plans", repo: "obra/superpowers", path: "skills/writing-plans", group: "Plan and think", what: "Breaks a design into small steps that can each be checked.", use: "Before a change that touches many files." },
  { name: "test-driven-development", repo: "obra/superpowers", path: "skills/test-driven-development", group: "Build it right", what: "Makes the agent write a failing test first, then the code.", use: "For rules, prices, permissions and every bug." },
  { name: "systematic-debugging", repo: "obra/superpowers", path: "skills/systematic-debugging", group: "Build it right", what: "Finds the cause before changing anything.", use: "As soon as the first fix fails." },
  { name: "verification-before-completion", repo: "obra/superpowers", path: "skills/verification-before-completion", group: "Build it right", what: "No “done” without running the check and showing the output.", use: "On every task." },
  { name: "supabase-postgres-best-practices", repo: "supabase/agent-skills", path: "skills/supabase-postgres-best-practices", group: "Build it right", what: "Indexes, security rules and fast queries, from the Supabase team.", use: "Whenever tables or queries change." },
  { name: "vercel-react-best-practices", repo: "vercel-labs/agent-skills", path: "skills/react-best-practices", group: "Build it right", what: "Performance rules for React and Next.js, from Vercel.", use: "When building or reviewing React code." },
  { name: "improve-codebase-architecture", repo: "mattpocock/skills", path: "skills/engineering/improve-codebase-architecture", group: "Build it right", what: "Looks for places where the structure makes changes hard.", use: "Every few weeks." },
  { name: "frontend-design", repo: "anthropics/skills", path: "skills/frontend-design", group: "Make it look designed", what: "Pushes the agent to choose a direction instead of the default look.", use: "Before the first screen." },
  { name: "unslop", repo: "heydamir/unslop", path: "", group: "Make it look designed", what: "Finds the signs of generated design on a screen and fixes them layer by layer.", use: "On a screen that works but looks generic." },
  { name: "impeccable", repo: "pbakaus/impeccable", path: "", group: "Make it look designed", what: "A set of design commands such as critique, audit and polish.", use: "For the last round on a screen." },
  { name: "web-design-guidelines", repo: "vercel-labs/agent-skills", path: "skills/web-design-guidelines", group: "Make it look designed", what: "Checks an interface against a long list of rules on usability and access.", use: "Before you show it to people." },
  { name: "webapp-testing", repo: "anthropics/skills", path: "skills/webapp-testing", group: "Check and secure", what: "Lets the agent open your local app in a browser and look at it.", use: "After every change to a screen." },
  { name: "security-review", repo: "getsentry/skills", path: "skills/security-review", group: "Check and secure", what: "Reviews code for real, exploitable holes, from the Sentry team.", use: "Before you merge anything with login, money or data." },
  { name: "security-and-hardening", repo: "addyosmani/agent-skills", path: "skills/security-and-hardening", group: "Check and secure", what: "Safe habits for input, login and stored data while building.", use: "When writing routes and forms." },
  { name: "differential-review", repo: "trailofbits/skills", path: "plugins/differential-review/skills/differential-review", group: "Check and secure", what: "Reviews a change for security, from a security research firm.", use: "On large or risky changes." },
  { name: "requesting-code-review", repo: "obra/superpowers", path: "skills/requesting-code-review", group: "Check and secure", what: "Hands your change to a fresh reviewer.", use: "Before each merge." },
];
export const installCommand = (s: Skill) => `npx skills add ${s.repo} --skill ${s.name}`;
export const skillUrl = (s: Skill) => `https://github.com/${s.repo}${s.path ? `/tree/HEAD/${s.path}` : ""}`;

export const TOOLS = [
  { name: "Playwright MCP", url: "https://github.com/microsoft/playwright-mcp", what: "Gives your agent a browser, so it can click through the app and see its own work." },
  { name: "Context7", url: "https://github.com/upstash/context7", what: "Feeds the agent current documentation, so it stops using functions that were removed." },
  { name: "gitleaks", url: "https://github.com/gitleaks/gitleaks", what: "Finds passwords and keys in your code and in all of its git history." },
];
