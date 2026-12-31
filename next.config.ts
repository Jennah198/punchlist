import type { NextConfig } from "next";

/** The Content-Security-Policy for pages is set in src/proxy.ts, because it needs a new nonce each time. */
const common = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium"],
  // The browser is a data file that no import points at, so it has to be named here to be deployed.
  outputFileTracingIncludes: { "/api/check": ["./node_modules/@sparticuz/chromium/bin/**"] },
  headers: async () => [
    { source: "/:path*", headers: common },
    { source: "/api/:path*", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" }] },
  ],
};

export default nextConfig;
