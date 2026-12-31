import { ImageResponse } from "next/og";

export const alt = "Punchlist: find what looks vibe coded, and fix it";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#e9ecea", color: "#1b2321", padding: 72 }}>
      <div style={{ display: "flex", background: "#5fb0dc", padding: "10px 28px", transform: "rotate(-2deg)", fontSize: 40, alignSelf: "flex-start" }}>Punchlist</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 88, lineHeight: 1.02, letterSpacing: -2 }}>Walk your site before your users do</div>
        <div style={{ fontSize: 34, color: "#4a5552" }}>Marks what looks vibe coded, breaks on a phone or leaves a door open</div>
      </div>
    </div>,
    size,
  );
}
