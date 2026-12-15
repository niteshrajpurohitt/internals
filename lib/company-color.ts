// Curated brand RGB triplets ("r, g, b") for subtle card bottom gradients.
const BRAND_ACCENT_RGB: Record<string, string> = {
  netflix: "229, 9, 20",
  airbnb: "255, 90, 95",
  canva: "0, 196, 204",
  shopify: "149, 191, 71",
  slack: "224, 30, 90",
  github: "139, 92, 246",
  meta: "0, 129, 251",
  spotify: "29, 185, 84",
  chrome: "66, 133, 244",
  "37signals": "234, 179, 8",
  cloudflare: "243, 128, 32",
  flyio: "139, 92, 246",
  discord: "88, 101, 242",
  tailscale: "79, 125, 243",
  datadog: "135, 82, 224",
  aws: "255, 153, 0",
  supabase: "62, 207, 142",
  clickhouse: "234, 179, 8",
  tigerbeetle: "249, 115, 22",
  cockroachdb: "105, 51, 255",
  scylladb: "34, 211, 238",
  planetscale: "120, 140, 165",
  duckdb: "234, 179, 8",
  stripe: "99, 91, 255",
  vercel: "140, 150, 165",
  figma: "242, 78, 30",
  linear: "94, 106, 210",
  uber: "130, 140, 155",
  webdev: "26, 115, 232",
  react: "56, 189, 248",
  evilmartians: "239, 68, 68",
  openai: "16, 163, 127",
  anthropic: "217, 119, 87",
  google: "66, 133, 244",
  huggingface: "245, 158, 11",
  crowdstrike: "224, 32, 32",
  gitlab: "252, 109, 38",
  fastly: "255, 40, 45",
  atlassian: "0, 82, 204",
};

const FALLBACK_PALETTE_RGB = [
  "59, 130, 246",
  "16, 185, 129",
  "249, 115, 22",
  "139, 92, 246",
  "236, 72, 153",
  "20, 184, 166",
  "234, 179, 8",
  "99, 102, 241",
];

/**
 * Returns a deterministic "r, g, b" string for a company based on its slug, name, or id.
 * Pure O(1) lookup/hash with zero runtime image or canvas work.
 */
export function getCompanyAccentRgb(
  slug?: string | null,
  companyId?: string | null,
  companyName?: string | null
): string {
  const cleanSlug = (slug || "").toLowerCase().trim();
  if (cleanSlug && BRAND_ACCENT_RGB[cleanSlug]) {
    return BRAND_ACCENT_RGB[cleanSlug];
  }

  const seed = cleanSlug || companyId || companyName || "internals";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % FALLBACK_PALETTE_RGB.length;
  return FALLBACK_PALETTE_RGB[index];
}

const MODAL_ACCENT_POOL = Array.from(new Set(Object.values(BRAND_ACCENT_RGB)));

/**
 * Picks a brand RGB color at random for ephemeral UI surfaces (e.g. login modal).
 */
export function getRandomCompanyAccentRgb(): string {
  const index = Math.floor(Math.random() * MODAL_ACCENT_POOL.length);
  return MODAL_ACCENT_POOL[index] ?? FALLBACK_PALETTE_RGB[0];
}
