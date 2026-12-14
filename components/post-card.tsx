"use client";

import { motion } from "motion/react";
import { PostWithCompany } from "@/lib/types";
import { CompanyAvatar } from "./company-avatar";
import { PostActionBar } from "./post-action-bar";

interface PostCardProps {
  post: PostWithCompany;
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

export function PostCard({ post }: PostCardProps) {
  const company = post.company || post.companies;
  const companyName = company?.name || "Engineering";
  const safeSourceUrl =
    post.source_url && /^https?:\/\//i.test(post.source_url)
      ? post.source_url
      : "#";

  return (
    <motion.article
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
      className="group cad-crosshair relative flex flex-col justify-between border border-neutral-950/20 bg-white p-4 transition-colors duration-150 hover:border-neutral-950/50 sm:p-4.5 dark:border-white/20 dark:bg-[#111111] dark:hover:border-white/50"
    >
      <div className="flex flex-1 flex-col">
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
        <h2 className="mt-3 text-[15px] font-semibold leading-snug tracking-tight text-neutral-950 transition-opacity group-hover:opacity-80 sm:text-lg dark:text-white">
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
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-950/70 sm:line-clamp-3 sm:text-sm dark:text-white/70">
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
