export type Prompt = { id: string; stage: "Before you build" | "While you build" | "When it breaks" | "Before you ship"; name: string; when: string; text: string };

export const PROMPTS: Prompt[] = [
  {
    id: "interview", stage: "Before you build", name: "Interview me first",
    when: "You have an idea and are about to type “build me an app that…”.",
    text: `I want to build: [one sentence].

Don't write code yet. Interview me, one question at a time, until you could explain the product to a stranger. Cover: who uses it and what they do today instead, the single most important action, what data we store and who may see it, what happens when something fails, what we will not build now, and how we'll know it works. When my answer is vague, offer two or three concrete choices and say which you'd pick.

Then write SPEC.md, two pages at most: the user, the main journey step by step, the data, who may do what, what is out of scope, and a list of checks that prove it's done.`,
  },
  {
    id: "plan", stage: "Before you build", name: "Plan in slices",
    when: "The spec is written and you want to start.",
    text: `Read SPEC.md. Plan the build as thin slices. Each slice goes from the screen to the database, can be used on its own, and is under about 300 lines of change.

For each slice: what the user can do afterwards, files touched, data changes, what could go wrong, and the exact command or steps that prove it works. Put the riskiest slice first. Use the simplest thing that works: one app, one relational database, no extra services unless you can say which number forces us to.

Show me the plan and stop. I'll say when to start slice 1.`,
  },
  {
    id: "schema", stage: "Before you build", name: "Design the data first",
    when: "Before the first table exists. This is the hardest thing to change later.",
    text: `Design the database for SPEC.md before any code. For each table give the columns, types, what may be empty and why, unique and check constraints, foreign keys with what happens on delete, and the indexes for the queries we'll run.

Money is whole cents with a currency. Moments are timestamptz in UTC. Every row that belongs to someone has an owner column. Write down who may read, add, change and delete each table.

Then attack your own design: show five wrong or contradictory situations it would still allow, and fix them. Give me the SQL and a short diagram.`,
  },
  {
    id: "rules-file", stage: "Before you build", name: "Write the project rules",
    when: "Once per project. The agent reads this file at the start of each session.",
    text: `Create CLAUDE.md (or AGENTS.md) for this project, under 60 lines. Only include what you couldn't find out by reading the code:

- The commands to run, test, check types and build
- Where business rules, database access and screens live
- Rules: check permissions on the server in every route, validate every input, no secrets in browser code, no new package without asking, no empty catch
- Never: touch production, run a reset or drop, edit a test to make it pass, force push
- “Done” means types, lint, tests and build pass, and you've shown me the output

Leave out anything general like “write clean code”.`,
  },
  {
    id: "slice", stage: "While you build", name: "Build one slice with proof",
    when: "For each feature.",
    text: `Build slice [n] from the plan and nothing else.

1. Search for existing code that does something similar and tell me what you'll reuse.
2. Write the tests from the spec first. Run them and show me that they fail for the right reason.
3. Write the smallest code that makes them pass. Don't change the tests.
4. Handle loading, empty, error and success. Check on the server who is asking.
5. Run types, lint, tests and build. Open the page in a browser and take a screenshot at 390 and 1280 pixels wide.

Finish with: what changed, the output of the checks, what you're unsure about, and what I should click to try it.`,
  },
  {
    id: "design", stage: "While you build", name: "Design with a point of view",
    when: "For any screen people will judge you by.",
    text: `Design [screen] for [who], who are usually [where, on what device, in what mood].

First write a direction in five lines: the real-world place or object this comes from, one accent colour and why, one typeface and why, the spacing steps (multiples of 4), and the one thing on the screen worth remembering.

Avoid what every generated page has: violet or blue gradients, gradient text, glows, frosted glass, a pill above the headline, three equal icon cards, emoji as icons, small spaced capitals, everything centred, invented numbers and logos.

Use real content, including a very long name and an empty list. After my yes, build it, take screenshots, and list what still looks generic before you show me.`,
  },
  {
    id: "teach", stage: "While you build", name: "Explain it so I own it",
    when: "After a feature works and before you move on.",
    text: `Explain the change you just made as if I'll have to fix it alone at night.

Follow one real request through it, file by file. Then tell me: which decision here was hardest and what you chose against, what will break first with 100 times the users, what a hostile user would try, and what you left out.

Finish with three questions to check that I understood. Wait for my answers and correct them honestly.`,
  },
  {
    id: "debug", stage: "When it breaks", name: "Find the cause, not a patch",
    when: "Something is broken and the first fix didn't work.",
    text: `There is a bug. What I did: [steps]. What I expected: [x]. What happened: [y, with the full error text].

Don't change any code yet.
1. Reproduce it and show me.
2. List the three most likely causes, with evidence for and against each from the code and logs.
3. Test the most likely one by adding logging or a small experiment, not a fix.
4. When you know the cause, explain in one sentence why it happens.
5. Write a test that fails because of it. Then fix it and show the test passing.
6. Look for the same mistake elsewhere.

If two attempts fail, stop, undo them, and tell me what you now know.`,
  },
  {
    id: "stuck", stage: "When it breaks", name: "Hand over to a fresh session",
    when: "The conversation is long and the agent goes in circles.",
    text: `We're stuck. Write HANDOFF.md for someone who knows nothing about this conversation: the goal, how to reproduce the problem, what we know for sure and how we know it, what we tried and why it failed, which files matter, and what you'd try next. Leave out guesses that turned out wrong unless they save time. Then undo every change that didn't help, so the code is back at the last good commit.

(Start a new conversation and say: read HANDOFF.md, question its assumptions, then continue.)`,
  },
  {
    id: "clean", stage: "When it breaks", name: "Clean up without changing behaviour",
    when: "The code has become a mess after many quick changes.",
    text: `Clean up [folder] without changing what it does.

First make sure tests cover today's behaviour, and add them where they're missing. Then list: rules written more than once, unused code and packages, files with more than one job, names that mislead, and layers that only pass things along. Rank them by how much trouble they cause.

Fix the top three, one commit each, with the tests passing after every commit. The result should be fewer lines. If you find a bug, write it down instead of fixing it here.`,
  },
  {
    id: "security", stage: "Before you ship", name: "Security review",
    when: "Before launch, and after any change to login, payment or data. Use a fresh session.",
    text: `Review this project the way an attacker would. This is my own app and I'm asking for a defensive review.

Check in this order:
1. Access: every route, action and table. Who may call it, and which line checks it? Can user B reach user A's data by changing an id?
2. Secrets: in browser code, git history, logs and error messages.
3. Input: where can text become HTML, SQL, a shell command, a file path or a server request?
4. Trust: prices, roles, ids or states taken from the client. Webhooks without a signature check.
5. Abuse: routes that cost money or send messages without a limit.
6. Packages: known vulnerabilities, unknown or unneeded ones.

For each finding: file and line, how someone would use it, how bad it is, and the fix. Mark clearly what you confirmed and what you suspect. Don't change anything until I've read it.`,
  },
  {
    id: "review", stage: "Before you ship", name: "Second opinion on a change",
    when: "Before merging. Use a fresh session, so it isn't defending its own work.",
    text: `Review the diff between this branch and main. You didn't write it. The goal of the change was: [one sentence].

Look for: things that don't do what the goal says, cases with empty, repeated, very large or simultaneous input, missing permission checks, hidden errors, weakened or skipped tests, code that already exists elsewhere, and changes that have nothing to do with the goal.

For each problem give the file, the line and an example that triggers it. Order by harm. Skip matters of taste. If it's fine, say so in one line.`,
  },
  {
    id: "load", stage: "Before you ship", name: "Will it survive real data?",
    when: "Everything is quick with your ten test rows.",
    text: `Write a seed script that creates 50,000 realistic rows in the main tables, including very long names, missing optional fields and one user who owns a lot. Never run it against production: make it refuse if the database isn't local.

Then open each page and give me a table: page, number of queries, slowest query with its plan, response size, time. Fix whatever grows with the number of rows: a query inside a loop, a missing index, a list without a limit, too many columns. Measure again and show before and after.`,
  },
  {
    id: "launch", stage: "Before you ship", name: "Go or no go",
    when: "The day before you tell people.",
    text: `Decide whether this can go live. Don't be polite.

Try to prove each line, and show the evidence: sign up, main action and payment work on the preview site at phone size; user B can't see user A's data; the site survives with email and other outside services switched off; a new account sees helpful empty screens; errors reach our monitoring; there is a backup, and it was restored; we can go back to the previous version; costs have a cap; no placeholder text, invented numbers or dead links.

Give me three lists: must fix before launch, fix this week, can wait. For anything you couldn't check, tell me exactly how to do it myself.`,
  },
];
