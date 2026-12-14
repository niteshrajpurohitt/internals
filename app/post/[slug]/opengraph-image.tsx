import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { findPostBySlug } from "@/lib/post-preview";

export const alt = "Internals — Engineering Article Preview";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const fontAssets = Promise.all([
  readFile(join(process.cwd(), "assets/fonts/SpaceGrotesk-Bold.woff")),
  readFile(join(process.cwd(), "assets/fonts/JetBrainsMono-Medium.woff")),
]);

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export default async function PostOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, [spaceGroteskBold, jetbrainsMonoMedium]] = await Promise.all([
    findPostBySlug(slug),
    fontAssets,
  ]);

  const companyName = (post?.company || post?.companies)?.name || "Engineering";
  const headline = truncate(post?.title || "Internals — Engineering Blogs, Without the Noise", 110);
  const summary = truncate(
    post?.summary ||
      "Technical deep dives, postmortems, and architecture lessons from top engineering teams.",
    190
  );
  const tags = (post?.tags || []).slice(0, 3);
  const readTime = post?.read_time || "";
  const titleFontSize = headline.length > 75 ? 46 : headline.length > 48 ? 54 : 62;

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
          padding: "64px 76px",
          color: "#ffffff",
          position: "relative",
          boxSizing: "border-box",
        }}
      >
        {/* Masked CAD Engineering Grid */}
        <svg
          width="1200"
          height="630"
          viewBox="0 0 1200 630"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
          }}
        >
          <defs>
            <pattern id="post-grid-minor" width="15" height="15" patternUnits="userSpaceOnUse">
              <path
                d="M 15 0 L 0 0 0 15"
                fill="none"
                stroke="rgba(255, 255, 255, 0.035)"
                strokeWidth="1"
              />
            </pattern>
            <pattern id="post-grid-major" width="60" height="60" patternUnits="userSpaceOnUse">
              <rect width="60" height="60" fill="url(#post-grid-minor)" />
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke="rgba(255, 255, 255, 0.09)"
                strokeWidth="1"
              />
            </pattern>
            <radialGradient id="post-cad-fade" cx="80%" cy="22%" r="75%" fx="80%" fy="22%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <mask id="post-cad-mask">
              <rect width="1200" height="630" fill="url(#post-cad-fade)" />
            </mask>
          </defs>
          <rect width="1200" height="630" fill="url(#post-grid-major)" mask="url(#post-cad-mask)" />
        </svg>

        {/* Top Bar: Internals Brand + Company / Read Time */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="30" height="30" viewBox="168 168 688 688" fill="none">
              <path
                d="M168.01 168.01H320.76V243.4H168.01Zm267.41 0H855.99V243.4H435.42Zm-267.41 84.2H320.76V419.53H168.01Zm267.41 0H855.99V419.53H703.24V320.67H588.58v98.86H435.42ZM168.01 428.34H320.76V595.66H168.01Zm267.41 0H588.58V595.66H435.42Zm267.82 0H855.99V595.66H703.24ZM168.01 604.47H320.76V771.79H168.01Zm267.41 0H588.58V771.79H435.42Zm267.82 0H855.99V771.79H703.24ZM168.01 780.6H320.76v75.39H168.01Zm267.41 0H588.58v75.39H435.42Zm267.82 0H855.99v75.39H703.24Z"
                fill="#ffffff"
                fillRule="evenodd"
              />
            </svg>
            <span
              style={{
                fontFamily: "JetBrains Mono",
                fontSize: 20,
                fontWeight: 500,
                color: "#ffffff",
              }}
            >
              Internals
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: "JetBrains Mono",
              fontSize: 17,
              color: "#d4d4d4",
              border: "1px solid rgba(255,255,255,0.22)",
              backgroundColor: "rgba(17,17,17,0.9)",
              padding: "8px 16px",
            }}
          >
            <span style={{ color: "#ffffff", textTransform: "uppercase" }}>{companyName}</span>
            {readTime ? <span style={{ color: "#737373" }}>· {readTime}</span> : null}
          </div>
        </div>

        {/* Main Content: Headline + Summary */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div
            style={{
              fontFamily: "Space Grotesk",
              fontSize: titleFontSize,
              fontWeight: 700,
              color: "#ffffff",
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
            }}
          >
            {headline}
          </div>
          <div
            style={{
              fontFamily: "JetBrains Mono",
              fontSize: 20,
              fontWeight: 500,
              color: "#a3a3a3",
              lineHeight: 1.45,
            }}
          >
            {summary}
          </div>
        </div>

        {/* Bottom Bar: Tags + Domain */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: 22,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {tags.map((tag) => (
              <span
                key={tag}
                style={{
                  fontFamily: "JetBrains Mono",
                  fontSize: 14,
                  color: "#d4d4d4",
                  border: "1px solid rgba(255,255,255,0.2)",
                  backgroundColor: "#111111",
                  padding: "6px 12px",
                  textTransform: "uppercase",
                }}
              >
                {tag}
              </span>
            ))}
          </div>

          <span
            style={{
              fontFamily: "JetBrains Mono",
              fontSize: 15,
              color: "#737373",
            }}
          >
            internals.niteshrajpurohit.in
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: "Space Grotesk",
          data: spaceGroteskBold,
          weight: 700,
          style: "normal",
        },
        {
          name: "JetBrains Mono",
          data: jetbrainsMonoMedium,
          weight: 500,
          style: "normal",
        },
      ],
    }
  );
}
