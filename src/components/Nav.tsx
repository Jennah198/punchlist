"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGES } from "@/lib/site";

export function Nav() {
  const path = usePathname();
  return (
    <header className="top">
      <div className="wrap top-in">
        <Link href="/" className="brand"><span className="tape brand-tape">Punchlist</span></Link>
        <nav aria-label="Main">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} aria-current={path.startsWith(p.href) ? "page" : undefined}>{p.name}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
