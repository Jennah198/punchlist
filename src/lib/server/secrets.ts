/**
 * Looks for private keys in files the page already sends to every visitor. Only the kind of key is
 * reported, never the key or the file it was in: the owner can find it with a search, and a stranger
 * checking somebody else's site learns no more than that.
 */
const KINDS: [string, RegExp][] = [
  ["Stripe secret key (sk_live_ or rk_live_)", /\b[sr]k_live_[A-Za-z0-9]{20,}/],
  ["Anthropic API key (sk-ant-)", /\bsk-ant-(?:api|admin)\d\d-[\w-]{40,}/],
  ["OpenAI API key (sk-proj-)", /\bsk-proj-[\w-]{40,}/],
  ["AWS access key (AKIA)", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token (ghp_ or github_pat_)", /\b(?:ghp_[A-Za-z0-9]{36}|github_pat_\w{60,})\b/],
  ["Supabase secret key (sb_secret_)", /\bsb_secret_[\w-]{20,}/],
  ["SendGrid key (SG.)", /\bSG\.[\w-]{20,24}\.[\w-]{40,46}\b/],
  ["Slack token (xoxb-)", /\bxox[bp]-\d{9,}-[\w-]{20,}/],
  ["private key file", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----[\s\\nr]*[A-Za-z0-9+/]{40,}/],
];

export function findSecrets(text: string): string[] {
  const found = KINDS.filter(([, re]) => re.test(text)).map(([kind]) => kind);
  for (const [, body] of text.matchAll(/\beyJ[\w-]{10,}\.(eyJ[\w-]{10,2000})\.[\w-]{20,}/g)) {
    try {
      const claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
      if (claims.role === "service_role") {
        found.push("Supabase service_role key");
        break;
      }
    } catch {
      // Not a token after all.
    }
  }
  return found;
}

export function usesSupabase(text: string): boolean {
  return /https:\/\/[a-z0-9]{20}\.supabase\.co/.test(text);
}
