import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

// Image generation cannot read CSS variables, so these hex values mirror the theme tokens in globals.css:
// green = --primary (light theme), cream = --background.
const GREEN = "#137738";
const CREAM = "#fcfaf7";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: GREEN,
          color: CREAM,
          fontSize: 22,
          fontWeight: 700,
          borderRadius: 8,
        }}
      >
        {SITE_NAME.charAt(0).toUpperCase()}
      </div>
    ),
    { ...size },
  );
}
