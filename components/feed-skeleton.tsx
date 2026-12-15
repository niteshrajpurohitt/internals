import { Fragment } from "react";

// Static placeholder shown while the feed streams in. Mirrors the Feed layout
// (typographic category tabs, inline sub-filters, 2-column split cards) to avoid layout shift.
const TAB_WIDTHS = ["w-7", "w-20", "w-12", "w-16", "w-24", "w-40", "w-36"];

export function FeedSkeleton() {
  return (
    <div className="w-full space-y-4" aria-busy="true" aria-label="Loading posts">
      {/* Row 1: Typographic Category Tabs over baseline with right-edge dissolve */}
      <div className="relative border-b border-neutral-950/15 dark:border-white/15">
        <div
          className="flex w-full items-center gap-4 overflow-hidden sm:gap-5"
          style={{
            WebkitMaskImage: "linear-gradient(to right, black calc(100% - 32px), transparent 100%)",
            maskImage: "linear-gradient(to right, black calc(100% - 32px), transparent 100%)",
          }}
        >
          {TAB_WIDTHS.map((w, i) => (
            <Fragment key={w}>
              <div className="relative shrink-0 pt-1 pb-2.5">
                <div
                  className={`skeleton-pulse h-3.5 rounded-xs ${
                    i === 0
                      ? "bg-neutral-950/20 dark:bg-white/25"
                      : "bg-neutral-950/10 dark:bg-white/12"
                  } ${w}`}
                />
                {i === 0 && (
                  <span
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-neutral-950/25 dark:bg-white/30"
                    aria-hidden="true"
                  />
                )}
              </div>
              {i === 2 && (
                <span
                  className="mb-1.5 h-3.5 w-px shrink-0 bg-neutral-950/15 dark:bg-white/15"
                  aria-hidden="true"
                />
              )}
            </Fragment>
          ))}
        </div>
      </div>

      {/* Row 2: Inline Company | Duration filter placeholders */}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 py-0.5">
        <div className="skeleton-pulse h-3 w-24 rounded-xs bg-neutral-950/12 dark:bg-white/12" />
        <span
          className="h-3.5 w-px shrink-0 bg-neutral-950/15 dark:bg-white/15"
          aria-hidden="true"
        />
        <div className="skeleton-pulse h-3 w-24 rounded-xs bg-neutral-950/12 dark:bg-white/12" />
      </div>

      {/* Row 3: 2-column PostCard skeletons */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex min-h-[224px] flex-col justify-between overflow-hidden rounded-sm border border-neutral-950/20 bg-white p-4 shadow-[0_1px_2px_rgba(10,10,10,0.06),0_4px_10px_rgba(10,10,10,0.03)] sm:p-4.5 dark:border-white/20 dark:bg-[#111111] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_20px_rgba(0,0,0,0.9)]"
          >
            <div className="skeleton-pulse">
              {/* Header metadata strip: avatar + company left, timestamp + read time right */}
              <div className="flex items-center justify-between gap-2 border-b border-neutral-950/15 pb-2.5 dark:border-white/15">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 shrink-0 rounded-full border border-neutral-950/15 bg-neutral-950/10 dark:border-white/15 dark:bg-white/10" />
                  <div className="h-3 w-20 rounded-xs bg-neutral-950/12 dark:bg-white/15" />
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="h-2.5 w-9 rounded-xs bg-neutral-950/8 dark:bg-white/8" />
                  <div className="h-2.5 w-12 rounded-xs bg-neutral-950/8 dark:bg-white/8" />
                </div>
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

            {/* Bottom Action Bar: rounded edge-to-edge divider, Read left, Save & Share right */}
            <div className="skeleton-pulse -mx-4 -mb-4 mt-3.5 flex items-center justify-between gap-2 rounded-t-sm border-t border-neutral-950/15 px-4 py-3 sm:-mx-4.5 sm:-mb-4.5 sm:px-4.5 dark:border-white/15">
              <div className="h-7 w-[72px] rounded-xs bg-neutral-950/18 dark:bg-white/20" />
              <div className="flex items-center gap-2">
                <div className="h-7 w-[72px] rounded-xs border border-neutral-950/15 bg-white dark:border-white/15 dark:bg-[#080808]" />
                <div className="h-7 w-[78px] rounded-xs border border-neutral-950/15 bg-white dark:border-white/15 dark:bg-[#080808]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
