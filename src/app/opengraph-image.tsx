import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/config";

export const alt = `${APP_NAME}: recall checks for secondhand sellers`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#f6f5f1", color: "#1c2b26" }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: "#14532d" }}>{APP_NAME}</div>
        <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.1, marginTop: 24 }}>Check for recalls before you list.</div>
        <div style={{ fontSize: 36, marginTop: 24, color: "#176238" }}>CPSC · NHTSA car seats · FDA food, in one search</div>
      </div>
    ),
    size,
  );
}
