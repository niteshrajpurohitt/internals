import { Suspense } from "react";
import type { Metadata } from "next";
import { getCachedCompanies, getCompanies, getPosts, getPostCount } from "@/lib/supabase";
import {
  DEFAULT_FEED_FILTERS,
  isTopicCategory,
  parseFeedFilters,
  serverRenderableFilters,
  type FeedFilters,
} from "@/lib/feed-filters";
import { Feed } from "@/components/feed";
import { FeedSkeleton } from "@/components/feed-skeleton";
import { Footer } from "@/components/footer";
import { Container } from "@/components/container";
import { Hero } from "@/components/hero";

// Fetches feed data separately so the page shell (header, hero) can be sent
// immediately while posts stream in behind the <Suspense> boundary below.
type HomeSearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const DURATION_TITLES: Record<string, string> = {
  quick: "Under 5 min",
  standard: "5–10 min",
  long: "10+ min",
};

// A shared filtered link (e.g. ?category=postmortems&company=stripe) gets a matching
// title, so it reads well in browser tabs and link previews.
export async function generateMetadata({
  searchParams,
}: {
  searchParams: HomeSearchParams;
}): Promise<Metadata> {
  const params = await searchParams;
  if (!params.category && !params.company && !params.duration) return {};

  const companies = await getCachedCompanies().catch(() => []);
  const filters = parseFeedFilters(params, companies);
  const company = companies.find((c) => c.id === filters.companyId);

  const parts = [
    company?.name,
    isTopicCategory(filters.category) ? filters.category : null,
    DURATION_TITLES[filters.duration],
  ].filter(Boolean);
  if (parts.length === 0) return {};

  const title = `${parts.join(" · ")} — Internals`;
  return {
    title,
    openGraph: { title },
    twitter: { title },
  };
}

async function FeedSection({ searchParams }: { searchParams: HomeSearchParams }) {
  const params = await searchParams;
  const hasFilterParams = Boolean(params.category || params.company || params.duration);

  const companiesPromise = getCompanies({ minPosts: 2 }).catch((err) => {
    console.warn("HomePage getCompanies warning:", err);
    return [];
  });

  // The company slug in the URL must be turned into an id before posts can be
  // queried, so only wait for companies first when a filter was actually given.
  const initialFilters: FeedFilters = hasFilterParams
    ? parseFeedFilters(params, await companiesPromise)
    : DEFAULT_FEED_FILTERS;
  const query = serverRenderableFilters(initialFilters);
  const queryOptions = {
    companyId: query.companyId,
    category: query.category,
    duration: query.duration,
  };

  const [companies, posts, totalCount] = await Promise.all([
    companiesPromise,
    getPosts({ offset: 0, limit: 20, ...queryOptions }).catch((err) => {
      console.warn("HomePage getPosts warning:", err);
      return [];
    }),
    getPostCount(queryOptions).catch((err) => {
      console.warn("HomePage getPostCount warning:", err);
      return 0;
    }),
  ]);

  return (
    <Feed
      initialPosts={posts}
      companies={companies}
      totalCount={totalCount}
      initialFilters={initialFilters}
    />
  );
}

export default function HomePage({ searchParams }: { searchParams: HomeSearchParams }) {
  return (
    <main className="flex flex-1 flex-col justify-between">
      <Container size="default" className="flex flex-1 flex-col pt-8 pb-0 sm:pt-10">
        {/* Hero Section */}
        <Hero />

        {/* Interactive Client Feed (Search, Filter, Cards) — streamed in */}
        <section
          aria-label="Engineering Posts Feed"
          className="-mx-4 flex-1 border-t border-neutral-950/15 bg-white/45 px-4 pt-4 pb-14 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_-2px_10px_rgba(10,10,10,0.025)] sm:-mx-6 sm:px-6 sm:pt-5 sm:pb-16 min-[928px]:rounded-t-sm min-[928px]:border-x dark:border-white/15 dark:bg-[#0c0c0c]/75 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]"
        >
          <Suspense fallback={<FeedSkeleton />}>
            <FeedSection searchParams={searchParams} />
          </Suspense>
        </section>
      </Container>

      {/* Sleek Footer with Fair Use Guardrails */}
      <Footer className="mt-0" />
    </main>
  );
}
