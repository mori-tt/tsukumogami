import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const dynamic = "force-static";
export const alt = "Tsukumogami — your neglected code comes back to haunt you";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0b1026",
          color: "#efe6d2",
          fontFamily: "serif",
        }}
      >
        {/* Torii silhouette */}
        <svg
          width="220"
          height="160"
          viewBox="0 0 320 240"
          fill="none"
          stroke="#d9411e"
          strokeWidth="12"
          strokeLinecap="round"
        >
          <line x1="20" y1="55" x2="300" y2="55" />
          <line x1="20" y1="55" x2="40" y2="30" />
          <line x1="300" y1="55" x2="280" y2="30" />
          <line x1="50" y1="90" x2="270" y2="90" />
          <line x1="85" y1="90" x2="85" y2="230" />
          <line x1="235" y1="90" x2="235" y2="230" />
        </svg>
        <div style={{ fontSize: 72, marginTop: 24 }}>Tsukumogami</div>
        <div style={{ fontSize: 36, color: "#d9411e", marginTop: 8 }}>
          付喪神
        </div>
        <div style={{ fontSize: 28, color: "#f2a33a", marginTop: 24 }}>
          Your neglected code comes back to haunt you.
        </div>
      </div>
    ),
    size,
  );
}
