"use client";

import { motion } from "motion/react";
import { PostWithCompany } from "@/lib/types";
import { getCompanyAccentRgb } from "@/lib/company-color";
import { CompanyAvatar } from "./company-avatar";
import { PostActionBar } from "./post-action-bar";

interface PostCardProps {
  post: PostWithCompany;
  animateEntrance?: boolean;
}

function getRelativeTime(dateString: string): string {
  try {
    if (!dateString) return "Recent";
    const published = new Date(dateString);
    if (isNaN(published.getTime())) return "Recent";
    const now = new Date();
    const diffMs = now.getTime() - published.getTime();
    if (diffMs < 0) return "Just now";
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "1d ago";
    if (diffDays < 30) return `${diffDays}d ago`;
    return published.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "Recent";
  }
}

export function PostCard({ post, animateEntrance = false }: PostCardProps) {
  const company = post.company || post.companies;
  const companyName = company?.name || "Engineering";
  const accentRgb = getCompanyAccentRgb(company?.slug, post.company_id, companyName);
  const safeSourceUrl =
    post.source_url && /^https?:\/\//i.test(post.source_url)
      ? post.source_url
      : "#";

  return (
    <motion.article
      initial={animateEntrance ? { opacity: 0, scale: 0.992 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col justify-between overflow-hidden rounded-sm border border-neutral-950/20 bg-white p-4 shadow-[0_1px_2px_rgba(10,10,10,0.06),0_4px_10px_rgba(10,10,10,0.03)] transition-colors duration-150 hover:border-neutral-950/50 sm:p-4.5 dark:border-white/20 dark:bg-[#111111] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_20px_rgba(0,0,0,0.9)] dark:hover:border-white/50"
    >
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-11 opacity-75 transition-opacity duration-200 group-hover:opacity-100 dark:opacity-50 dark:group-hover:opacity-80"
        style={{
          background: `linear-gradient(to top, rgba(${accentRgb}, 0.24) 0%, rgba(${accentRgb}, 0.08) 55%, transparent 100%)`,
        }}
        aria-hidden="true"
      />

      <div className="relative z-[1] flex flex-1 flex-col">
        {/* Header metadata strip */}
        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-950/15 pb-2.5 font-mono text-xs dark:border-white/15">
          <CompanyAvatar
            websiteUrl={company?.website_url}
            companyName={companyName}
            slug={company?.slug}
          />

          <span className="font-mono text-[11px] font-bold tracking-wider text-neutral-950 uppercase dark:text-white">
            {companyName}
          </span>

          <span className="text-neutral-950/40 dark:text-white/40">·</span>

          <span className="text-[10px] text-neutral-950/55 dark:text-white/55">
            {getRelativeTime(post.published_at)}
          </span>

          {post.read_time && (
            <>
              <span className="text-neutral-950/40 dark:text-white/40">·</span>
              <span className="text-[10px] text-neutral-950/55 dark:text-white/55">
                {post.read_time}
              </span>
            </>
          )}
        </div>

        {/* Title (stretched link covers the card cleanly without nesting buttons inside <a>) */}
        <h2 className="mt-3 text-[15px] font-semibold leading-snug tracking-tight text-neutral-950 transition-opacity group-hover:opacity-80 sm:text-base dark:text-white">
          <a
            href={safeSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="after:absolute after:inset-0 after:z-0 focus:outline-none focus-visible:underline"
          >
            {post.title}
          </a>
        </h2>

        {/* Summary */}
        <p className="mt-2 flex-1 line-clamp-3 text-xs leading-relaxed text-neutral-950/70 dark:text-white/70">
          {post.summary}
        </p>

        {/* Bottom Action Bar */}
        <PostActionBar
          postId={post.id}
          postTitle={post.title}
          postSlug={post.slug}
          companyName={companyName}
          safeSourceUrl={safeSourceUrl}
          size="compact"
        />
      </div>
    </motion.article>
  );
}
