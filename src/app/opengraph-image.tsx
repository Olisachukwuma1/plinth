import { ImageResponse } from "next/og";
import { SITE_NAME, TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME}: ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Hex values mirror the theme tokens in globals.css (image generation cannot read CSS variables).
const GREEN = "#137738";
const CREAM = "#fcfaf7";
const TINT = "#d9f3dd";

/** Default share image for every page that does not set its own. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: GREEN,
          color: CREAM,
        }}
      >
        <div style={{ display: "flex", fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>{SITE_NAME}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{TAGLINE}</div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 32, color: TINT }}>
            Demo marketplace. Stripe test mode, nothing charged or shipped.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
