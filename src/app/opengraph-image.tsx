import { ImageResponse } from "next/og";

export const alt = "Music.io — Where every emotion finds its sound";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The preview image shown when a link to the site is shared.
export default function OpengraphImage() {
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
          background: "linear-gradient(160deg, #6e4555 0%, #372029 100%)",
          color: "white",
          fontFamily: "serif",
        }}
      >
        <div style={{ fontSize: 64, fontWeight: 700, color: "#fcf4f5" }}>Music.io</div>
        <div style={{ marginTop: 24, fontSize: 48, display: "flex" }}>
          Where every&nbsp;<span style={{ color: "#e8b4bc" }}>Emotion</span>&nbsp;finds its&nbsp;
          <span style={{ color: "#dc909d" }}>Sound</span>
        </div>
      </div>
    ),
    size,
  );
}
