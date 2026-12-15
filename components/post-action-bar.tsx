"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bookmark, Check, Share2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useBookmarks } from "@/lib/bookmark-context";
import { useToast } from "@/lib/toast-context";
import { sharePostLink } from "@/lib/share";

const LEFT_PAGE_OPEN =
  "M12 5 C10.8 3.6 9.5 3 8 3 C6.5 3 5 3 4 3 C2.9 3 2 3.9 2 5 C2 8 2 14 2 17 C2 18.1 2.9 19 4 19 C5 19 6.5 19 8 19 C9.5 19 10.8 19.6 12 21";
const LEFT_PAGE_CLOSED =
  "M12 5 C12 5 12 5 12 5 C12 5 12 5 12 5 C12 5 12 5 12 5 C12 8 12 14 12 17 C12 18.5 12 19.5 12 20 C12 20.5 12 21 12 21 C12 21 12 21 12 21";
const RIGHT_PAGE_OPEN =
  "M12 5 C13.2 3.6 14.5 3 16 3 C17.5 3 19 3 20 3 C21.1 3 22 3.9 22 5 C22 8 22 14 22 17 C22 18.1 21.1 19 20 19 C19 19 17.5 19 16 19 C14.5 19 13.2 19.6 12 21";
const RIGHT_PAGE_CLOSED = LEFT_PAGE_CLOSED;

const BOOK_PAGES = [
  { key: "left", open: LEFT_PAGE_OPEN, closed: LEFT_PAGE_CLOSED },
  { key: "right", open: RIGHT_PAGE_OPEN, closed: RIGHT_PAGE_CLOSED },
] as const;

const ARROW_ARMS = ["M17 7 L7 7", "M17 7 L17 17"] as const;

function ReadMorphIcon({ active, className }: { active: boolean; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Left & Right Book Pages folding into the center spine */}
      {BOOK_PAGES.map(({ key, open, closed }) => (
        <motion.path
          key={key}
          initial={false}
          animate={{
            d: active ? closed : open,
            opacity: active ? 0 : 1,
          }}
          transition={{
            d: { duration: 0.14, delay: active ? 0 : 0.1, ease: "easeInOut" },
            opacity: { duration: 0.08, delay: 0.08 },
          }}
        />
      ))}

      {/* Center Spine rotating 45deg into the ArrowUpRight shaft */}
      <motion.line
        x1={12}
        x2={12}
        initial={false}
        animate={{
          y1: active ? 4.93 : 5,
          y2: active ? 19.07 : 21,
          rotate: active ? 45 : 0,
        }}
        style={{ transformOrigin: "12px 12px", transformBox: "view-box" }}
        transition={{
          duration: 0.16,
          delay: active ? 0.08 : 0.04,
          ease: [0.22, 1, 0.36, 1],
        }}
      />

      {/* Arrowhead arms drawing out from the top-right tip (17, 7) */}
      {ARROW_ARMS.map((d) => (
        <motion.path
          key={d}
          d={d}
          initial={false}
          animate={{
            pathLength: active ? 1 : 0,
            opacity: active ? 1 : 0,
          }}
          transition={{
            pathLength: { duration: 0.12, delay: active ? 0.18 : 0, ease: "easeOut" },
            opacity: { duration: 0.04, delay: active ? 0.18 : 0.08 },
          }}
        />
      ))}
    </svg>
  );
}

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
  const [isReadHovered, setIsReadHovered] = useState(false);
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
      <motion.a
        href={safeSourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 500, damping: 25 }}
        onMouseEnter={() => setIsReadHovered(true)}
        onMouseLeave={() => setIsReadHovered(false)}
        onFocus={() => setIsReadHovered(true)}
        onBlur={() => setIsReadHovered(false)}
        className={`inline-flex ${btnHeight} ${btnPad} ${btnText} items-center justify-center rounded-xs bg-neutral-950 bg-gradient-to-b from-neutral-800 to-neutral-950 font-mono font-bold uppercase tracking-wider text-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] transition-colors dark:bg-white dark:from-white dark:to-neutral-200 dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.14)]`}
      >
        <ReadMorphIcon active={isReadHovered} className={`shrink-0 ${iconSize}`} />
        <span>Read</span>
      </motion.a>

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
        <motion.span
          key={`icon-${burstKey}`}
          initial={burstKey > 0 ? { scale: 0.65, y: 2 } : false}
          animate={{ scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 16 }}
          className="inline-flex items-center justify-center"
        >
          <Bookmark className={`${iconSize} ${isSaved ? "fill-current" : ""}`} />
        </motion.span>
        <span className="inline-flex items-center">
          <span>Save</span>
          <AnimatePresence initial={false}>
            {isSaved && (
              <motion.span
                key="saved-d"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 450, damping: 28 }}
                className="inline-block overflow-hidden whitespace-nowrap"
              >
                d
              </motion.span>
            )}
          </AnimatePresence>
        </span>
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
