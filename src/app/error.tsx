"use client";

export default function Failed({ reset }: { error: Error; reset: () => void }) {
  return <div className="page wrap"><h1>This page broke</h1><p className="lead">That is our mistake. Trying again often helps.</p><button type="button" className="btn main" onClick={reset}>Try again</button></div>;
}
