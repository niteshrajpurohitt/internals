import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { findPostBySlug } from "@/lib/post-preview";
import { getCompanyAccentRgb } from "@/lib/company-color";
import { getCompanyDomain } from "@/lib/company-domain";

export const alt = "Internals — Engineering Article Preview";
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

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

function formatPublishedDate(dateString?: string | null): string {
  if (!dateString) return "";
  try {
    const parsed = new Date(dateString);
    if (isNaN(parsed.getTime())) return "";
    return parsed
      .toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
      .toUpperCase();
  } catch {
    return "";
  }
}

function getSourceHost(sourceUrl?: string | null): string {
  if (!sourceUrl) return "";
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const SATORI_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/gif",
  "image/svg+xml",
]);

async function fetchCompanyLogoDataUri(domain: string): Promise<string | null> {
  if (!domain) return null;
  try {
    const res = await fetch(
      `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; InternalsOG/1.0)",
        },
        signal: AbortSignal.timeout(3500),
        next: { revalidate: 86400 },
      }
    );
    if (!res.ok) return null;

    const rawType = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!SATORI_IMAGE_TYPES.has(rawType)) return null;

    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > 256 * 1024) return null;

    return `data:${rawType};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function PostOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, [ibmPlexSansBold, ibmPlexMonoMedium, flowerDataUri]] = await Promise.all([
    findPostBySlug(slug),
    staticAssets,
  ]);

  const company = post?.company || post?.companies;
  const companyName = company?.name || "Engineering";
  const companyInitial = companyName.charAt(0).toUpperCase();
  const accentRgb = getCompanyAccentRgb(company?.slug, post?.company_id, companyName);
  const companyDomain = getCompanyDomain(company?.website_url, company?.slug);
  const logoDataUri = await fetchCompanyLogoDataUri(companyDomain);

  const headline = truncate(post?.title || "Internals — Engineering Blogs, Without the Noise", 110);
  const summary = truncate(
    post?.summary ||
      "Technical deep dives, postmortems, and architecture lessons from top engineering teams.",
    185
  );
  const readTime = post?.read_time || "";
  const publishedDate = formatPublishedDate(post?.published_at);
  const sourceHost = getSourceHost(post?.source_url);
  const titleFontSize = headline.length > 78 ? 50 : headline.length > 48 ? 58 : 66;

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
          padding: "56px 76px",
          color: "#ffffff",
          position: "relative",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {/* Subtle company accent glow */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 220,
            backgroundImage: `linear-gradient(to top, rgba(${accentRgb}, 0.22) 0%, rgba(${accentRgb}, 0.06) 55%, rgba(${accentRgb}, 0) 100%)`,
          }}
        />

        {/* Subtle dithered flower watermark */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={flowerDataUri}
          width={230}
          height={326}
          alt=""
          style={{
            position: "absolute",
            right: 48,
            bottom: 68,
            opacity: 0.16,
          }}
        />

        {/* Main Content: Company Eyebrow + Bigger Headline + Summary */}
        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "center",
            gap: 20,
            maxWidth: 860,
          }}
        >
          {/* Company Eyebrow */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontFamily: "IBM Plex Mono",
              fontSize: 17,
              fontWeight: 500,
            }}
          >
            {logoDataUri ? (
              <div
                style={{
                  width: 30,
                  height: 30,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 9999,
                  border: "1px solid rgba(255,255,255,0.22)",
                  backgroundColor: "#ffffff",
                  overflow: "hidden",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoDataUri}
                  width={30}
                  height={30}
                  alt=""
                  style={{ objectFit: "cover", borderRadius: 9999 }}
                />
              </div>
            ) : (
              <div
                style={{
                  width: 30,
                  height: 30,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 9999,
                  border: `1px solid rgba(${accentRgb}, 0.55)`,
                  backgroundColor: `rgba(${accentRgb}, 0.16)`,
                  color: "#ffffff",
                  fontSize: 14,
                }}
              >
                {companyInitial}
              </div>
            )}
            <span style={{ color: "#ffffff", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {companyName}
            </span>
            {readTime ? (
              <span style={{ color: "#8a8a8a" }}>· {readTime.toUpperCase()}</span>
            ) : null}
          </div>

          <div
            style={{
              fontFamily: "IBM Plex Sans",
              fontSize: titleFontSize,
              fontWeight: 700,
              color: "#ffffff",
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            {headline}
          </div>
          <div
            style={{
              fontFamily: "IBM Plex Mono",
              fontSize: 18,
              fontWeight: 500,
              color: "#a3a3a3",
              lineHeight: 1.5,
            }}
          >
            {summary}
          </div>
        </div>

        {/* Bottom Bar: Published Date / Source Host + Domain */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: 20,
            fontFamily: "IBM Plex Mono",
            fontSize: 15,
            fontWeight: 500,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#8a8a8a" }}>
            {publishedDate ? <span>{publishedDate}</span> : null}
            {publishedDate && sourceHost ? <span style={{ color: "#525252" }}>·</span> : null}
            {sourceHost ? <span style={{ color: "#a3a3a3" }}>{sourceHost}</span> : null}
          </div>

          <span style={{ color: "#a3a3a3" }}>internals.niteshrajpurohit.in</span>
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
