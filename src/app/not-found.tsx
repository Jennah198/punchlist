import Link from "next/link";

export default function NotFound() {
  return <div className="page wrap"><h1>There is no page here</h1><p className="lead">The address may be mistyped, or the page has moved.</p><p><Link href="/learn">See all lessons</Link></p></div>;
}
