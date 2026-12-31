import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Semi_Condensed, Permanent_Marker } from "next/font/google";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { REPO, SITE } from "@/lib/site";
import "./globals.css";

const text = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-text" });
const head = Barlow_Semi_Condensed({ subsets: ["latin"], weight: ["600"], variable: "--font-head" });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--font-marker" });

// Every page view needs its own script nonce, so pages are rendered on request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Punchlist: find what looks vibe coded, and fix it", template: "%s | Punchlist" },
  description: "Paste a link or drop a screenshot. Punchlist marks the spots that look generated, break on a phone or leave a door open, and teaches what experienced developers check before they ship.",
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#e9ecea" }, { media: "(prefers-color-scheme: dark)", color: "#151918" }] };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${head.variable} ${marker.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Nav />
        <main id="main">{children}</main>
        <footer className="foot">
          <div className="wrap foot-in">
            <p>A punch list is what an inspector writes on the last walk through a new building, with blue tape on each spot that needs work.</p>
            <ul>
              <li><Link href="/about">How the checker works</Link></li>
              <li><Link href="/research">Research and sources</Link></li>
              <li><a href={REPO}>Code on GitHub</a></li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
