import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Internals — Engineering Blogs, Without the Noise";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const staticAssets = Promise.all([
  readFile(join(process.cwd(), "assets/fonts/IBMPlexSans-Bold.woff")),
  readFile(join(process.cwd(), "assets/fonts/IBMPlexMono-Medium.woff")),
  readFile(join(process.cwd(), "public/images/hero-flower-dither.png")).then(
    (buf) => `data:image/png;base64,${buf.toString("base64")}`
  ),
]);

export default async function OpenGraphImage() {
  const [ibmPlexSansBold, ibmPlexMonoMedium, flowerDataUri] = await staticAssets;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#080808",
          padding: "64px 84px",
          color: "#ffffff",
          position: "relative",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {/* Subtle ambient vignette behind the flower */}
        <div
          style={{
            position: "absolute",
            right: -60,
            bottom: -60,
            width: 600,
            height: 600,
            borderRadius: 9999,
            backgroundImage:
              "radial-gradient(circle, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 45%, rgba(8,8,8,0) 72%)",
          }}
        />

        {/* Bayer-dithered flower on the right */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={flowerDataUri}
          width={332}
          height={470}
          alt=""
          style={{
            position: "absolute",
            right: 52,
            bottom: 0,
            opacity: 0.88,
          }}
        />

        {/* Top Header: Logo + Brand Name */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          {/* Internals Geometric Architecture Glyph */}
          <svg
            width="30"
            height="30"
            viewBox="168 168 688 688"
            fill="none"
            shapeRendering="crispEdges"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M168.01 168.01H320.76V243.4H168.01Zm267.41 0H855.99V243.4H435.42Zm-267.41 84.2H320.76V419.53H168.01Zm267.41 0H855.99V419.53H703.24V320.67H588.58v98.86H435.42ZM168.01 428.34H320.76V595.66H168.01Zm267.41 0H588.58V595.66H435.42Zm267.82 0H855.99V595.66H703.24ZM168.01 604.47H320.76V771.79H168.01Zm267.41 0H588.58V771.79H435.42Zm267.82 0H855.99V771.79H703.24ZM168.01 780.6H320.76v75.39H168.01Zm267.41 0H588.58v75.39H435.42Zm267.82 0H855.99v75.39H703.24Z"
              fill="#ffffff"
              fillRule="evenodd"
            />
          </svg>
          <span
            style={{
              fontFamily: "IBM Plex Sans",
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              color: "#ffffff",
            }}
          >
            Internals
          </span>
        </div>

        {/* Core Hero Headline + Subtitle */}
        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "center",
            gap: 24,
            maxWidth: 740,
          }}
        >
          <div
            style={{
              fontFamily: "IBM Plex Sans",
              fontSize: 78,
              fontWeight: 700,
              color: "#ffffff",
              lineHeight: 1.04,
              letterSpacing: "-0.04em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Engineering Blogs,</span>
            <span>Without the Noise.</span>
          </div>

          <div
            style={{
              fontFamily: "IBM Plex Mono",
              fontSize: 20,
              fontWeight: 500,
              color: "#a3a3a3",
              lineHeight: 1.45,
            }}
          >
            Technical blogs from top engineering teams, all in one place.
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "IBM Plex Sans",
          data: ibmPlexSansBold,
          weight: 700,
          style: "normal",
        },
        {
          name: "IBM Plex Mono",
          data: ibmPlexMonoMedium,
          weight: 500,
          style: "normal",
        },
      ],
    }
  );
}
