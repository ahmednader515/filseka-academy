import { ImageResponse } from "next/og";
import { getSiteContent } from "@/lib/site-content";
export const revalidate = 60;
export async function GET() {
  const site = await getSiteContent();
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, color: "white", background: "linear-gradient(135deg,#080808,#290c14)", borderBottom: "18px solid #e11d2e" }}><div style={{ fontSize: 88, fontWeight: 700, display: "flex" }}>{site.name}</div><div style={{ fontSize: 30, marginTop: 36, color: "#fda4af", display: "flex" }}>felseka-academy.com</div></div>, { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } });
}
