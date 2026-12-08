import { ImageResponse } from "next/og";

export const alt = "Hôtel El Sahel – Douéra";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 80,
        background: "radial-gradient(ellipse at 70% 40%, rgba(246,216,160,.35), transparent 50%), linear-gradient(180deg,#06140f,#0B2923)", color: "#F7F5EF" }}>
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 10, color: "#C5A46D" }}>HÔTEL · DOUÉRA</div>
        <div style={{ display: "flex", fontSize: 150, lineHeight: 1, marginTop: 10, fontFamily: "serif" }}>El Sahel</div>
        <div style={{ display: "flex", width: 200, height: 2, background: "#C5A46D", margin: "36px 0" }} />
        <div style={{ display: "flex", fontSize: 40, fontFamily: "serif" }}>L’élégance de l’hospitalité à Douéra.</div>
      </div>
    ),
    size,
  );
}
