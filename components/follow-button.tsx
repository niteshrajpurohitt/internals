"use client";

import { AnimatePresence, motion } from "motion/react";
import { useFollows, type FollowTarget } from "@/lib/follow-context";

const PLUS_TO_CHECK_LINES = [
  {
    key: "bar-left",
    plus: { x1: 5, y1: 12, x2: 19, y2: 12 },
    check: { x1: 4, y1: 12, x2: 9, y2: 17 },
  },
  {
    key: "bar-right",
    plus: { x1: 12, y1: 5, x2: 12, y2: 19 },
    check: { x1: 20, y1: 6, x2: 9, y2: 17 },
  },
] as const;

function FollowMorphIcon({ active, className }: { active: boolean; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PLUS_TO_CHECK_LINES.map(({ key, plus, check }) => (
        <motion.line
          key={key}
          initial={false}
          animate={active ? check : plus}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
    </svg>
  );
}

interface FollowButtonProps {
  target: FollowTarget;
  /** "label": "+ FOLLOW" / "✓ FOLLOWING" (page headers). "icon": boxed +/✓. "inline": unboxed typographic trigger. */
  variant?: "label" | "icon" | "inline";
  className?: string;
}

const BASE =
  "inline-flex h-7 shrink-0 cursor-pointer items-center justify-center rounded-xs border font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-100";
const ON =
  "border-neutral-950 bg-neutral-950 text-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] dark:border-white dark:bg-white dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.14)]";
const OFF =
  "border-neutral-950/20 bg-white text-neutral-950/70 shadow-[0_1px_1px_rgba(10,10,10,0.04)] hover:border-neutral-950/50 hover:text-neutral-950 dark:border-white/20 dark:bg-[#111111] dark:text-white/70 dark:shadow-[0_1px_2px_rgba(0,0,0,0.8)] dark:hover:border-white/50 dark:hover:text-white";

const INLINE_BASE =
  "inline-flex shrink-0 cursor-pointer items-center justify-center font-mono text-[11px] font-bold uppercase tracking-wider transition-colors duration-100";
const INLINE_ON = "text-neutral-950 dark:text-white";
const INLINE_OFF =
  "text-neutral-950/55 hover:text-neutral-950 dark:text-white/55 dark:hover:text-white";

export function FollowButton({ target, variant = "label", className = "" }: FollowButtonProps) {
  const { isFollowing, toggleFollow } = useFollows();
  const following = isFollowing(target);
  const isIconOnly = variant === "icon";
  const isInline = variant === "inline";
  const description = following
    ? `Following ${target.label}. Click to unfollow`
    : `Follow ${target.label}: its posts appear under the Following tab`;

  const toneClass = isInline
    ? `${INLINE_BASE} gap-1 py-0.5 ${following ? INLINE_ON : INLINE_OFF}`
    : `${BASE} ${isIconOnly ? "w-7" : "gap-1.5 px-2.5"} ${following ? ON : OFF}`;

  return (
    <motion.button
      type="button"
      initial={isIconOnly ? { opacity: 0, scale: 0.8 } : false}
      animate={{ opacity: 1, scale: 1 }}
      whileTap={{ scale: 0.92 }}
      transition={{ duration: 0.12 }}
      onClick={() => toggleFollow(target)}
      aria-pressed={following}
      aria-label={description}
      title={description}
      className={`${toneClass} ${className}`}
    >
      <FollowMorphIcon active={following} className={`shrink-0 ${isIconOnly ? "h-3.5 w-3.5" : "h-3 w-3"}`} />
      {!isIconOnly && (
        <span className="inline-flex items-center">
          <span>Follow</span>
          <AnimatePresence initial={false}>
            {following && (
              <motion.span
                key="following-ing"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 450, damping: 28 }}
                className="inline-block overflow-hidden whitespace-nowrap"
              >
                ing
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      )}
    </motion.button>
  );
}
