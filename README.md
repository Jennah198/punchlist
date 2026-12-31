# Punchlist

Walk your site before your users do. Paste a link or drop a screenshot, and Punchlist puts tape on the spots that look vibe coded, break on a phone or leave a door open. For each one it says what to change.

![The checker showing numbered tape marks on a page and the list beside it](docs/result.png)

Try it at **https://punchlist-chi.vercel.app**

It also teaches what experienced developers check before they ship:

- **39 lessons** on security, crashes, databases, architecture, testing, going live and design. Each says why the demo looked fine, what goes wrong with real people, how to test your own app for it, and a prompt that fixes it.
- **14 prompts** for each stage, from the first idea to the last check, and 18 agent skills worth a look.
- **A list to tick off** before you launch.
- **The research** behind it, with links and how far to trust each source.

## How the checker works

A link is opened in a real browser at desktop and phone size. The page is measured (colours, fonts, spacing, contrast, words, errors, headers) and compared with 43 fixed rules in [`src/lib/rules.ts`](src/lib/rules.ts). No AI is involved, so the same page gives the same list. One button copies the whole list as a prompt for your coding agent.

A screenshot is read inside your browser and never uploaded. Pixels alone only show colour and balance, so for the rest you can paste a prompt into any AI chat, or use your own Gemini or Claude key. The key goes from your browser straight to that service.

It can't tell who made a page, and it can't see your server or database. A short list is not proof that an app is safe.

## Run it

You need Node 24 or newer and Chrome or Chromium.

```bash
npm install
npm run dev
```

No keys or accounts are needed. If Chrome is in an unusual place, set `CHROME_PATH` (see `.env.example`).

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

The tests open real pages in a real browser: one full of tells, one made with care, and several that must be refused.

## Put it online

It is ready for Vercel: import the repo and deploy. There the checker uses the Chromium that comes with `@sparticuz/chromium`. The limit on checks per visitor is kept in memory, so on a busy site add a rate limit for `/api/check` in your host's firewall.

## Opening strangers' links safely

A server that opens any address can be tricked into opening private ones. The browser here has no direct way out. All its traffic goes through a small proxy ([`src/lib/server/net.ts`](src/lib/server/net.ts)) that looks up each name, refuses anything that isn't a public internet address, and connects to the exact address it checked. That covers redirects, scripts and DNS tricks as well. There are also limits on time, size, ports and the number of checks at once.

Found a problem? Open an issue. For a security hole, use GitHub's private vulnerability report.

## Credits

Several design rules follow [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0). Sources for the lessons are listed on the research page. Code under the [MIT license](LICENSE).
