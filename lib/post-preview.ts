import { cache } from "react";
import { getPostBySlug } from "@/lib/supabase";
import type { PostWithCompany } from "@/lib/types";

/**
 * Per-request memoized lookup so `generateMetadata` and the page component
 * share a single Supabase query.
 */
export const findPostBySlug = cache(async (slug: string): Promise<PostWithCompany | null> => {
  return getPostBySlug(slug).catch((err) => {
    console.warn(`[post/${slug}] getPostBySlug failed:`, err);
    return null;
  });
});
