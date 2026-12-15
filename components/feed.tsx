"use client";

import { Fragment, useState, useMemo, useEffect, useRef } from "react";

import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { PostWithCompany, Company, CategoryFilter } from "@/lib/types";
import { interleavePostsByCompany } from "@/lib/feed-utils";
import { useSearch } from "@/lib/search-context";
import { useAuth } from "@/lib/auth-context";
import { useBookmarks } from "@/lib/bookmark-context";
import { useFollows, type FollowTarget } from "@/lib/follow-context";
import {
  categoryToSlug,
  DEFAULT_FEED_FILTERS,
  isTopicCategory,
  sameFilters,
  serverRenderableFilters,
  writeFeedFiltersToParams,
  type FeedFilters,
} from "@/lib/feed-filters";
import { PostCard } from "./post-card";
import { FollowButton } from "./follow-button";

interface FeedProps {
  initialPosts: PostWithCompany[];
  companies: Company[];
  totalCount?: number;
  /** Filters from the page URL. `initialPosts` were fetched with these (minus personal views). */
  initialFilters?: FeedFilters;
}

const CATEGORIES: CategoryFilter[] = [
  "All",
  "Following",
  "Saved",
  "Classics",
  "Postmortems",
  "AI & Machine Learning",
  "Distributed Systems",
  "Databases & Storage",
  "Infrastructure & Cloud",
  "Low-Level & Compilers",
  "Web & Platforms",
];

function SavedCounterRoll({ count }: { count: number }) {
  // Track the previous count in state (not a ref) so render stays pure
  const [prevCount, setPrevCount] = useState(count);
  const [direction, setDirection] = useState(1);
  if (count !== prevCount) {
    setDirection(count > prevCount ? 1 : -1);
    setPrevCount(count);
  }

  return (
    <span className="relative inline-flex h-3.5 min-w-[0.65rem] items-center justify-center overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={count}
          initial={{ y: direction >= 0 ? "100%" : "-100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: direction >= 0 ? "-100%" : "100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 450, damping: 28 }}
          className="inline-flex items-center justify-center leading-none"
        >
          {count}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Feed({
  initialPosts,
  companies,
  totalCount,
  initialFilters = DEFAULT_FEED_FILTERS,
}: FeedProps) {
  const { searchQuery, setSearchQuery } = useSearch();
  const { user, openLoginModal } = useAuth();
  const { bookmarkCount, fetchSavedPosts, bookmarkedPostIds } = useBookmarks();
  const { followedCompanyIds, followedCategories, followCount, isLoadingFollows } = useFollows();

  const [initialIds] = useState(() => new Set(initialPosts.map((p) => p.id)));
  const [posts, setPosts] = useState<PostWithCompany[]>(initialPosts);
  const [hasMore, setHasMore] = useState(
    totalCount ? initialPosts.length < totalCount : true
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>(initialFilters.category);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(initialFilters.companyId);
  const [selectedDuration, setSelectedDuration] = useState<string>(initialFilters.duration);

  // The filters `initialPosts` were rendered with on the server. When the reader's
  // filters match these (and there is no search), the server list is reused as-is.
  const serverFilters = useMemo(() => serverRenderableFilters(initialFilters), [initialFilters]);

  // Comma-joined, sorted follow lists: stable strings for the query URL and effect deps.
  const followCompaniesParam = useMemo(
    () => Array.from(followedCompanyIds).sort().join(","),
    [followedCompanyIds]
  );
  const followCategoriesParam = useMemo(
    () => Array.from(followedCategories).map(categoryToSlug).sort().join(","),
    [followedCategories]
  );
  const [isFiltering, setIsFiltering] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [retryTrigger, setRetryTrigger] = useState(0);

  const isFirstSearch = useRef(true);

  const [prevInitialPosts, setPrevInitialPosts] = useState(initialPosts);
  if (initialPosts !== prevInitialPosts) {
    setPrevInitialPosts(initialPosts);
    setPosts(initialPosts);
    if (totalCount) setHasMore(initialPosts.length < totalCount);
  }

  const buildQueryUrl = (offset: number, limit: number) => {
    const params = new URLSearchParams();
    params.set("offset", offset.toString());
    params.set("limit", limit.toString());
    if (selectedCompanyId !== "all") params.set("companyId", selectedCompanyId);
    if (selectedCategory === "Following") {
      params.set("following", "1");
      if (followCompaniesParam) params.set("followCompanies", followCompaniesParam);
      if (followCategoriesParam) params.set("followCategories", followCategoriesParam);
    } else if (selectedCategory !== "All" && selectedCategory !== "Saved") {
      params.set("category", selectedCategory);
    }
    if (selectedDuration !== "all") params.set("duration", selectedDuration);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    return `/api/posts?${params.toString()}`;
  };

  const displayedPosts = useMemo(() => {
    if (selectedCategory === "Saved") {
      if (!user) return [];
      return posts.filter((p) => bookmarkedPostIds.has(p.id));
    }
    if (selectedCategory === "Following" && !user) return [];
    return posts;
  }, [selectedCategory, user, posts, bookmarkedPostIds]);

  // Keep the address bar in sync with the shareable filters, so the current view can
  // be copied, bookmarked or reloaded. replaceState (like the search box) avoids a
  // navigation and doesn't pile up history entries on every click.
  useEffect(() => {
    if (typeof window === "undefined" || window.location.pathname !== "/") return;
    const url = new URL(window.location.href);
    const before = url.search;
    writeFeedFiltersToParams(
      url.searchParams,
      { category: selectedCategory, companyId: selectedCompanyId, duration: selectedDuration },
      companies
    );
    if (url.search !== before) {
      window.history.replaceState(window.history.state, "", url.toString());
    }
  }, [selectedCategory, selectedCompanyId, selectedDuration, companies]);

  useEffect(() => {
    if (selectedCategory === "Saved") {
      if (!user) return;
      let active = true;
      queueMicrotask(() => {
        if (active) setIsFiltering(true);
      });
      fetchSavedPosts().then((saved) => {
        if (!active) return;
        let filtered = saved;
        if (selectedCompanyId !== "all") {
          filtered = filtered.filter(
            (p) => (p.company?.id || p.companies?.id) === selectedCompanyId
          );
        }
        if (selectedDuration !== "all") {
          filtered = filtered.filter((p) => {
            const match = p.read_time?.match(/(\d+)/);
            const mins = match ? parseInt(match[1], 10) : 0;
            if (selectedDuration === "quick") return mins < 5;
            if (selectedDuration === "standard") return mins >= 5 && mins <= 10;
            if (selectedDuration === "long") return mins > 10;
            return true;
          });
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          filtered = filtered.filter((p) => {
            const titleMatch = p.title.toLowerCase().includes(q);
            const summaryMatch = p.summary.toLowerCase().includes(q);
            const companyMatch =
              (p.company?.name || p.companies?.name || "").toLowerCase().includes(q) ||
              (p.company?.slug || p.companies?.slug || "").toLowerCase().includes(q);
            const tagsMatch = (p.tags || []).some((t) => t.toLowerCase().includes(q));
            return titleMatch || summaryMatch || companyMatch || tagsMatch;
          });
        }
        setPosts(filtered);
        setHasMore(false);
        setIsFiltering(false);
      });
      return () => {
        active = false;
      };
    }

    if (selectedCategory === "Following") {
      // Signed out: displayedPosts is empty and the empty state asks them to sign in.
      // Still loading follows: wait, so we don't flash "follow something" first.
      if (!user) {
        queueMicrotask(() => setIsFiltering(false));
        return;
      }
      if (isLoadingFollows) return;
      if (followCount === 0) {
        queueMicrotask(() => {
          setPosts([]);
          setHasMore(false);
          setIsFiltering(false);
          setFilterError(null);
        });
        return;
      }
    }

    const matchesServerRender =
      sameFilters(
        { category: selectedCategory, companyId: selectedCompanyId, duration: selectedDuration },
        serverFilters
      ) && !searchQuery.trim();

    if (matchesServerRender) {
      if (posts !== initialPosts) {
        queueMicrotask(() => {
          setPosts(initialPosts);
          setHasMore(totalCount ? initialPosts.length < totalCount : true);
          setIsFiltering(false);
        });
      } else {
        queueMicrotask(() => {
          setIsFiltering(false);
        });
      }
      return;
    }

    const abortController = new AbortController();
    queueMicrotask(() => {
      if (!abortController.signal.aborted) {
        setIsFiltering(true);
        setFilterError(null);
      }
    });

    const debounceDelay = isFirstSearch.current ? 0 : (searchQuery ? 250 : 0);
    isFirstSearch.current = false;

    const timer = setTimeout(async () => {
      try {
        const url = buildQueryUrl(0, 20);
        const res = await fetch(url, { signal: abortController.signal });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || `HTTP error ${res.status}`);
        }
        const data = await res.json();
        setPosts(data.posts || []);
        setHasMore(data.hasMore);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setPosts([]);
        setFilterError(err instanceof Error ? err.message : "Failed to load articles");
      } finally {
        if (!abortController.signal.aborted) setIsFiltering(false);
      }
    }, debounceDelay);

    return () => { clearTimeout(timer); abortController.abort(); };
  }, [selectedCategory, selectedCompanyId, selectedDuration, searchQuery, retryTrigger, initialPosts, totalCount, user, fetchSavedPosts, serverFilters, followCompaniesParam, followCategoriesParam, followCount, isLoadingFollows]);

  const loadMorePosts = async () => {
    if (isLoadingMore || !hasMore || isFiltering) return;
    setIsLoadingMore(true);
    setLoadMoreError(null);
    try {
      const url = buildQueryUrl(posts.length, 20);
      const res = await fetch(url);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `HTTP error ${res.status}`);
      }
      const data = await res.json();
      if (data.posts && data.posts.length > 0) {
        setPosts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueNew = data.posts.filter((p: PostWithCompany) => !existingIds.has(p.id));
          const isGeneral = selectedCompanyId === "all" && !searchQuery.trim();
          // Only interleave the newly loaded page and append it, so cards the
          // reader has already seen never jump to a different position.
          return [...prev, ...(isGeneral ? interleavePostsByCompany(uniqueNew, 2) : uniqueNew)];
        });
        setHasMore(data.hasMore);
      } else {
        setHasMore(false);
      }
    } catch (err: unknown) {
      setLoadMoreError(err instanceof Error ? err.message : "Failed to load more posts");
    } finally {
      setIsLoadingMore(false);
    }
  };

  const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false);
  const [durationDropdownOpen, setDurationDropdownOpen] = useState(false);
  const companyDropdownRef = useRef<HTMLDivElement>(null);
  const durationDropdownRef = useRef<HTMLDivElement>(null);
  const categoryBarRef = useRef<HTMLDivElement>(null);

  const handleResetFilters = () => {
    setSelectedCategory("All");
    setSelectedCompanyId("all");
    setSelectedDuration("all");
    setSearchQuery("");
    setFilterError(null);
    setLoadMoreError(null);
    if (categoryBarRef.current) {
      categoryBarRef.current.scrollTo({ left: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (companyDropdownRef.current && !companyDropdownRef.current.contains(event.target as Node)) {
        setCompanyDropdownOpen(false);
      }
      if (durationDropdownRef.current && !durationDropdownRef.current.contains(event.target as Node)) {
        setDurationDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCompanyDropdownOpen(false);
        setDurationDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const DURATION_OPTIONS = useMemo(
    () => [
      { value: "all", label: "ALL" },
      { value: "quick", label: "< 5 MIN" },
      { value: "standard", label: "5 – 10 MIN" },
      { value: "long", label: "10+ MIN" },
    ],
    []
  );

  const currentCompanyLabel = useMemo(() => {
    if (selectedCompanyId === "all") return "ALL";
    const found = companies.find((c) => c.id === selectedCompanyId);
    return found ? found.name.toUpperCase() : "ALL";
  }, [selectedCompanyId, companies]);

  const currentDurationLabel = useMemo(() => {
    const found = DURATION_OPTIONS.find((d) => d.value === selectedDuration);
    return found ? found.label : "ALL";
  }, [selectedDuration, DURATION_OPTIONS]);

  // Follow toggles, shown right next to the filter they belong to
  const categoryFollowTarget = useMemo<FollowTarget | null>(
    () =>
      isTopicCategory(selectedCategory)
        ? { kind: "category", category: selectedCategory, label: selectedCategory }
        : null,
    [selectedCategory]
  );
  const companyFollowTarget = useMemo<FollowTarget | null>(() => {
    const company =
      selectedCompanyId !== "all" ? companies.find((c) => c.id === selectedCompanyId) : null;
    return company ? { kind: "company", companyId: company.id, label: company.name } : null;
  }, [selectedCompanyId, companies]);

  const eligibleCompanies = useMemo(() => {
    return companies.filter((c) => c.post_count === undefined || c.post_count >= 2);
  }, [companies]);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const el = categoryBarRef.current;
    if (!el) return;

    const checkScroll = () => {
      setCanScrollLeft(el.scrollLeft > 4);
      setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
    };

    checkScroll();
    el.addEventListener("scroll", checkScroll, { passive: true });
    window.addEventListener("resize", checkScroll);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, []);

  const scrollMaskStyle = useMemo(() => {
    if (canScrollLeft && canScrollRight) {
      return {
        WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 28px, black calc(100% - 32px), transparent 100%)",
        maskImage: "linear-gradient(to right, transparent 0%, black 28px, black calc(100% - 32px), transparent 100%)",
      };
    }
    if (canScrollRight) {
      return {
        WebkitMaskImage: "linear-gradient(to right, black calc(100% - 32px), transparent 100%)",
        maskImage: "linear-gradient(to right, black calc(100% - 32px), transparent 100%)",
      };
    }
    if (canScrollLeft) {
      return {
        WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 28px, black 100%)",
        maskImage: "linear-gradient(to right, transparent 0%, black 28px, black 100%)",
      };
    }
    return undefined;
  }, [canScrollLeft, canScrollRight]);

  return (
    <div className="w-full space-y-4">
      {/* Category Tabs (Row 1: Editorial typographic tabs over baseline with soft edge dissolve) */}
      <div className="relative border-b border-neutral-950/15 dark:border-white/15">
        <div
          ref={categoryBarRef}
          style={scrollMaskStyle}
          className="no-scrollbar flex w-full items-center gap-4 overflow-x-auto font-mono text-xs sm:gap-5"
        >
          {CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            const isSaved = category === "Saved";

            return (
              <Fragment key={category}>
                <button
                  type="button"
                  onClick={() => {
                    if ((isSaved || category === "Following") && !user) {
                      openLoginModal();
                    } else {
                      setSelectedCategory(category);
                      if (category === "All" && categoryBarRef.current) {
                        categoryBarRef.current.scrollTo({ left: 0, behavior: "smooth" });
                      }
                    }
                  }}
                  className={`relative shrink-0 cursor-pointer pt-1 pb-2.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? "text-neutral-950 dark:text-white"
                      : "text-neutral-950/50 hover:text-neutral-950/85 dark:text-white/50 dark:hover:text-white/85"
                  }`}
                >
                  <span className="inline-flex items-center">
                    <span>{category}</span>
                    {isSaved && (
                      <AnimatePresence initial={false}>
                        {user && bookmarkCount > 0 && (
                          <motion.span
                            key="saved-count-pill"
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: "auto", opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            transition={{ type: "spring", stiffness: 450, damping: 28 }}
                            className="inline-flex items-center overflow-hidden whitespace-nowrap"
                          >
                            <span className="pl-1">(</span>
                            <SavedCounterRoll count={bookmarkCount} />
                            <span>)</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    )}
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="feed-category-underline"
                      transition={{ type: "spring", stiffness: 500, damping: 36 }}
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-neutral-950 dark:bg-white"
                      aria-hidden="true"
                    />
                  )}
                </button>
                {isSaved && (
                  <span
                    className="mb-1.5 h-3.5 w-px shrink-0 bg-neutral-950/15 dark:bg-white/15"
                    aria-hidden="true"
                  />
                )}
              </Fragment>
            );
          })}
        </div>
      </div>

      {/* Sub-Filters: Company & Duration */}
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          {/* Company Dropdown */}
          <div className="flex items-center gap-2.5" ref={companyDropdownRef}>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setCompanyDropdownOpen((prev) => !prev);
                  setDurationDropdownOpen(false);
                }}
                className="group inline-flex cursor-pointer items-center gap-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors"
              >
                <span className="text-neutral-950/45 transition-colors group-hover:text-neutral-950/70 dark:text-white/45 dark:group-hover:text-white/70">
                  Company /
                </span>
                <span
                  className={
                    selectedCompanyId !== "all" || companyDropdownOpen
                      ? "text-neutral-950 dark:text-white"
                      : "text-neutral-950/75 transition-colors group-hover:text-neutral-950 dark:text-white/75 dark:group-hover:text-white"
                  }
                >
                  {currentCompanyLabel}
                </span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                    companyDropdownOpen
                      ? "rotate-180 text-neutral-950 dark:text-white"
                      : "text-neutral-950/45 group-hover:text-neutral-950 dark:text-white/45 dark:group-hover:text-white"
                  }`}
                />
              </button>

              <AnimatePresence>
                {companyDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -4 }}
                    style={{ transformOrigin: "top left" }}
                    transition={{ duration: 0.12, ease: "easeOut" }}
                    className="absolute left-0 top-full z-50 mt-1 max-h-64 min-w-[200px] overflow-y-auto rounded-sm border border-neutral-950/25 bg-white py-1 shadow-lg font-mono text-xs uppercase dark:border-white/25 dark:bg-[#111111]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCompanyId("all");
                        setCompanyDropdownOpen(false);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-left font-bold transition-colors ${
                        selectedCompanyId === "all"
                          ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                          : "text-neutral-950/80 hover:bg-neutral-950/5 dark:text-white/80 dark:hover:bg-white/5"
                      }`}
                    >
                      <span>ALL</span>
                      {selectedCompanyId === "all" && <span className="text-[10px]">●</span>}
                    </button>
                    {eligibleCompanies.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSelectedCompanyId(c.id);
                          setCompanyDropdownOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-left font-bold transition-colors ${
                          selectedCompanyId === c.id
                            ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                            : "text-neutral-950/80 hover:bg-neutral-950/5 dark:text-white/80 dark:hover:bg-white/5"
                        }`}
                      >
                        <span className="truncate pr-2">{c.name.toUpperCase()}</span>
                        {selectedCompanyId === c.id && <span className="shrink-0 text-[10px]">●</span>}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {companyFollowTarget && <FollowButton variant="inline" target={companyFollowTarget} />}
          </div>

          <span
            className="h-3.5 w-px shrink-0 bg-neutral-950/15 dark:bg-white/15"
            aria-hidden="true"
          />

          {/* Duration Dropdown */}
          <div className="flex items-center gap-1.5" ref={durationDropdownRef}>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setDurationDropdownOpen((prev) => !prev);
                  setCompanyDropdownOpen(false);
                }}
                className="group inline-flex cursor-pointer items-center gap-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors"
              >
                <span className="text-neutral-950/45 transition-colors group-hover:text-neutral-950/70 dark:text-white/45 dark:group-hover:text-white/70">
                  Duration /
                </span>
                <span
                  className={
                    selectedDuration !== "all" || durationDropdownOpen
                      ? "text-neutral-950 dark:text-white"
                      : "text-neutral-950/75 transition-colors group-hover:text-neutral-950 dark:text-white/75 dark:group-hover:text-white"
                  }
                >
                  {currentDurationLabel}
                </span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                    durationDropdownOpen
                      ? "rotate-180 text-neutral-950 dark:text-white"
                      : "text-neutral-950/45 group-hover:text-neutral-950 dark:text-white/45 dark:group-hover:text-white"
                  }`}
                />
              </button>

              <AnimatePresence>
                {durationDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -4 }}
                    style={{ transformOrigin: "top left" }}
                    transition={{ duration: 0.12, ease: "easeOut" }}
                    className="absolute left-0 top-full z-50 mt-1 min-w-[130px] rounded-sm border border-neutral-950/25 bg-white py-1 shadow-lg font-mono text-xs uppercase dark:border-white/25 dark:bg-[#111111]"
                  >
                    {DURATION_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setSelectedDuration(opt.value);
                          setDurationDropdownOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-left font-bold transition-colors ${
                          selectedDuration === opt.value
                            ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                            : "text-neutral-950/80 hover:bg-neutral-950/5 dark:text-white/80 dark:hover:bg-white/5"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selectedDuration === opt.value && <span className="text-[10px]">●</span>}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>


        </div>

        {(categoryFollowTarget || selectedCategory !== "All" || selectedCompanyId !== "all" || selectedDuration !== "all" || searchQuery) && (
          <div className="flex items-center gap-4">
            {categoryFollowTarget && <FollowButton variant="inline" target={categoryFollowTarget} />}
            {(selectedCategory !== "All" || selectedCompanyId !== "all" || selectedDuration !== "all" || searchQuery) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="cursor-pointer font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-950/45 transition-colors hover:text-neutral-950 dark:text-white/45 dark:hover:text-white"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* Post List */}
      <div className="relative">
        <div
          className={`grid grid-cols-1 gap-3.5 sm:grid-cols-2 transition-[opacity,filter] duration-300 ease-out motion-reduce:transition-none ${
            isFiltering ? "opacity-40 blur-[1.5px] motion-reduce:blur-none pointer-events-none" : "opacity-100 blur-0"
          }`}
        >
          {displayedPosts.length > 0 ? (
            displayedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                animateEntrance={!initialIds.has(post.id)}
              />
            ))
          ) : filterError ? (
            <div className="col-span-full flex w-full flex-col items-center justify-center py-12 text-center">
              <div className="rounded-sm border border-red-500/30 bg-red-500/10 p-6 font-mono text-xs dark:border-red-400/30">
                <div className="mb-2 font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                  Something went wrong
                </div>
                <p className="mb-4 text-neutral-950/70 dark:text-white/70">
                  Cannot load posts right now. Please check your connection.
                </p>
                <button
                  type="button"
                  onClick={() => setRetryTrigger((prev) => prev + 1)}
                  className="inline-flex h-8 cursor-pointer items-center justify-center rounded-xs border border-neutral-950 bg-neutral-950 px-5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] transition-all hover:bg-neutral-800 active:scale-98 dark:border-white dark:bg-white dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.14)] dark:hover:bg-white/90"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <div className="col-span-full flex w-full justify-center py-12">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-xs border border-neutral-950 bg-neutral-950 px-6 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] transition-all hover:bg-neutral-800 active:scale-98 dark:border-white dark:bg-white dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.14)] dark:hover:bg-white/90"
              >
                {selectedCategory === "Saved"
                  ? "NO SAVED ARTICLES YET"
                  : selectedCategory === "Following"
                    ? followCount === 0
                      ? "FOLLOW A COMPANY OR CATEGORY TO BUILD YOUR FEED"
                      : "NO ARTICLES FROM WHAT YOU FOLLOW MATCH THESE FILTERS"
                    : "NO ARTICLES MATCH CURRENT FILTERS"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Show More — only displayed when articles are loaded and not in an error state */}
      {hasMore && displayedPosts.length > 0 && !filterError && (
        <div className="flex flex-col items-center justify-center pb-2 pt-8">
          <button
            type="button"
            onClick={loadMorePosts}
            disabled={isLoadingMore}
            className="inline-flex h-9 min-w-36 cursor-pointer items-center justify-center rounded-xs border border-neutral-950 bg-neutral-950 px-7 font-mono text-xs font-bold tracking-wider text-white shadow-[0_1px_2px_rgba(0,0,0,0.16)] transition-all hover:bg-neutral-800 active:scale-98 disabled:cursor-default disabled:opacity-70 dark:border-white dark:bg-white dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.14)] dark:hover:bg-white/90"
          >
            {isLoadingMore ? (
              <div
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white dark:border-black/30 dark:border-t-black"
                role="status"
                aria-label="Loading"
              />
            ) : (
              <span>SHOW MORE</span>
            )}
          </button>

          {loadMoreError && (
            <div className="mt-3 flex items-center gap-2 font-mono text-xs text-red-600 dark:text-red-400">
              <span>{loadMoreError}</span>
              <button
                type="button"
                onClick={loadMorePosts}
                className="font-bold underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
