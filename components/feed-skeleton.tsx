// Static placeholder shown while the feed streams in. Mirrors the Feed layout
// (category pills, sub-filters, 2-column card boxes) to avoid layout shift.
const PILL_WIDTHS = ["w-12", "w-24", "w-16", "w-20", "w-28", "w-44", "w-40"];

export function FeedSkeleton() {
  return (
    <div className="w-full space-y-5" aria-busy="true" aria-label="Loading posts">
      {/* Row 1: Category Pills with right-edge dissolve matching Feed */}
      <div
        className="flex w-full items-center gap-1.5 overflow-hidden pb-1"
        style={{
          WebkitMaskImage: "linear-gradient(to right, black calc(100% - 32px), transparent 100%)",
          maskImage: "linear-gradient(to right, black calc(100% - 32px), transparent 100%)",
        }}
      >
        {PILL_WIDTHS.map((w, i) => (
          <div
            key={i}
            className={`skeleton-pulse h-7 shrink-0 rounded-xs border ${
              i === 0
                ? "border-neutral-950/20 bg-neutral-950/15 dark:border-white/25 dark:bg-white/20"
                : "border-neutral-950/15 bg-white dark:border-white/15 dark:bg-[#111111]"
            } ${w}`}
          />
        ))}
      </div>

      {/* Row 2: Company & Duration labeled dropdown placeholders */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5">
          <div className="skeleton-pulse h-3 w-16 rounded-xs bg-neutral-950/10 dark:bg-white/10" />
          <div className="h-7 w-16 rounded-xs border border-neutral-950/15 bg-white dark:border-white/15 dark:bg-[#111111]" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="skeleton-pulse h-3 w-16 rounded-xs bg-neutral-950/10 dark:bg-white/10" />
          <div className="h-7 w-16 rounded-xs border border-neutral-950/15 bg-white dark:border-white/15 dark:bg-[#111111]" />
        </div>
      </div>

      {/* Row 3: 2-column PostCard skeletons */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex min-h-[224px] flex-col justify-between rounded-sm border border-neutral-950/20 bg-white p-4 sm:p-4.5 dark:border-white/20 dark:bg-[#111111]"
          >
            <div className="skeleton-pulse">
              {/* Header metadata strip: circular avatar + company + timestamp + read time */}
              <div className="flex items-center gap-2 border-b border-neutral-950/15 pb-2.5 dark:border-white/15">
                <div className="h-5 w-5 shrink-0 rounded-full border border-neutral-950/15 bg-neutral-950/10 dark:border-white/15 dark:bg-white/10" />
                <div className="h-3 w-20 rounded-xs bg-neutral-950/12 dark:bg-white/15" />
                <div className="h-2.5 w-10 rounded-xs bg-neutral-950/8 dark:bg-white/8" />
                <div className="h-2.5 w-12 rounded-xs bg-neutral-950/8 dark:bg-white/8" />
              </div>

              {/* Title (2 lines) */}
              <div className="mt-3 space-y-2">
                <div className="h-4 w-11/12 rounded-xs bg-neutral-950/12 dark:bg-white/14" />
                <div className="h-4 w-3/5 rounded-xs bg-neutral-950/10 dark:bg-white/10" />
              </div>

              {/* Summary (3 lines) */}
              <div className="mt-2.5 space-y-1.5">
                <div className="h-3 w-full rounded-xs bg-neutral-950/7 dark:bg-white/8" />
                <div className="h-3 w-11/12 rounded-xs bg-neutral-950/7 dark:bg-white/8" />
                <div className="h-3 w-2/3 rounded-xs bg-neutral-950/7 dark:bg-white/8" />
              </div>
            </div>

            {/* Bottom Action Bar: solid Read + bordered Save & Share buttons */}
            <div className="skeleton-pulse mt-3.5 flex items-center gap-2 border-t border-neutral-950/15 pt-3 dark:border-white/15">
              <div className="h-7 w-[68px] rounded-xs bg-neutral-950/18 dark:bg-white/20" />
              <div className="h-7 w-[68px] rounded-xs border border-neutral-950/15 bg-white dark:border-white/15 dark:bg-[#080808]" />
              <div className="h-7 w-[74px] rounded-xs border border-neutral-950/15 bg-white dark:border-white/15 dark:bg-[#080808]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
