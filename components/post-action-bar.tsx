"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, Bookmark, Check, Share2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useBookmarks } from "@/lib/bookmark-context";
import { useToast } from "@/lib/toast-context";
import { sharePostLink } from "@/lib/share";

interface PostActionBarProps {
  postId: string;
  postTitle: string;
  postSlug?: string;
  companyName: string;
  safeSourceUrl: string;
  size?: "compact" | "default";
}

export function PostActionBar({
  postId,
  postTitle,
  postSlug,
  companyName,
  safeSourceUrl,
  size = "default",
}: PostActionBarProps) {
  const [burstKey, setBurstKey] = useState(0);
  const [copiedRecently, setCopiedRecently] = useState(false);
  const justClickedBookmarkRef = useRef(false);
  const { user } = useAuth();
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const { showToast } = useToast();
  const isSaved = isBookmarked(postId);

  useEffect(() => {
    if (isSaved && justClickedBookmarkRef.current) {
      setBurstKey((k) => k + 1);
    }
    justClickedBookmarkRef.current = false;
  }, [isSaved]);

  const isCompact = size === "compact";
  const btnHeight = isCompact ? "h-7" : "h-9";
  const btnText = isCompact ? "text-[10px]" : "text-xs";
  const btnPad = isCompact ? "px-3 gap-1.5" : "px-5 gap-2";
  const iconSize = isCompact ? "h-3 w-3" : "h-3.5 w-3.5";
  const wrapperSpacing = isCompact
    ? "-mx-4 -mb-4 mt-3.5 px-4 py-3 sm:-mx-4.5 sm:-mb-4.5 sm:px-4.5 gap-2"
    : "-mx-5 -mb-5 mt-6 px-5 py-4 sm:-mx-7 sm:-mb-7 sm:px-7 sm:py-5 gap-2.5";

  const handleShare = async () => {
    const shareUrl = postSlug
      ? `${window.location.origin}/post/${encodeURIComponent(postSlug)}`
      : safeSourceUrl;
    await sharePostLink({
      title: postTitle,
      companyName,
      url: shareUrl,
      showToast,
      onCopied: () => {
        setCopiedRecently(true);
        setTimeout(() => setCopiedRecently(false), 1500);
      },
    });
  };

  return (
    <div
      className={`relative z-10 flex flex-wrap items-center justify-between rounded-t-sm border-t border-neutral-950/15 dark:border-white/15 ${wrapperSpacing}`}
    >
      <a
        href={safeSourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex ${btnHeight} ${btnPad} ${btnText} items-center justify-center rounded-xs border border-neutral-950 bg-neutral-950 font-mono font-bold uppercase tracking-wider text-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] transition-colors hover:bg-neutral-800 dark:border-white dark:bg-white dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.14)] dark:hover:bg-white/90`}
      >
        <span>Read</span>
        <ArrowUpRight className={`${iconSize} transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5`} />
      </a>

      <div className={`flex items-center ${isCompact ? "gap-2" : "gap-2.5"}`}>
        <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 500, damping: 25 }}
        onClick={() => {
          justClickedBookmarkRef.current = Boolean(user) && !isSaved;
          toggleBookmark(postId);
        }}
        aria-pressed={isSaved}
        aria-label={isSaved ? "Remove from saved" : "Save article"}
        className={`relative inline-flex ${btnHeight} ${btnPad} ${btnText} cursor-pointer items-center justify-center rounded-xs border font-mono font-bold uppercase tracking-wider transition-colors ${
          isSaved
            ? "border-neutral-950 bg-neutral-950 text-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] dark:border-white dark:bg-white dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.14)]"
            : "border-neutral-950/20 bg-white text-neutral-950/80 shadow-[0_1px_1px_rgba(10,10,10,0.04)] hover:border-neutral-950/50 hover:text-neutral-950 dark:border-white/20 dark:bg-[#080808] dark:text-white/80 dark:shadow-[0_1px_2px_rgba(0,0,0,0.8)] dark:hover:border-white/50 dark:hover:text-white"
        }`}
      >
        {burstKey > 0 && (
          <motion.span
            key={`ring-${burstKey}`}
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 1.35, opacity: 0 }}
            transition={{ duration: 0.38, ease: "easeOut" }}
            className="pointer-events-none absolute -inset-px rounded-xs border border-neutral-950 dark:border-white"
            aria-hidden="true"
          />
        )}
        <motion.span
          key={`icon-${burstKey}`}
          initial={burstKey > 0 ? { scale: 0.65, y: 2 } : false}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 16 }}
          className="inline-flex items-center justify-center"
        >
          <Bookmark className={`${iconSize} ${isSaved ? "fill-current" : ""}`} />
        </motion.span>
        <span>{isSaved ? "Saved" : "Save"}</span>
      </motion.button>

      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 500, damping: 25 }}
        onClick={handleShare}
        aria-label="Share article"
        className={`inline-flex ${btnHeight} ${btnPad} ${btnText} cursor-pointer items-center justify-center rounded-xs border font-mono font-bold uppercase tracking-wider transition-colors ${
          copiedRecently
            ? "border-neutral-950 bg-neutral-950 text-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] dark:border-white dark:bg-white dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.14)]"
            : "border-neutral-950/20 bg-white text-neutral-950/80 shadow-[0_1px_1px_rgba(10,10,10,0.04)] hover:border-neutral-950/50 hover:text-neutral-950 dark:border-white/20 dark:bg-[#080808] dark:text-white/80 dark:shadow-[0_1px_2px_rgba(0,0,0,0.8)] dark:hover:border-white/50 dark:hover:text-white"
        }`}
      >
        {copiedRecently ? <Check className={iconSize} /> : <Share2 className={iconSize} />}
        <span>{copiedRecently ? "Copied" : "Share"}</span>
      </motion.button>
      </div>
    </div>
  );
}
