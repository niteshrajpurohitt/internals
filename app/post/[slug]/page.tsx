import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { findPostBySlug } from "@/lib/post-preview";
import { getRelatedPosts } from "@/lib/supabase";
import { getCompanyAccentRgb } from "@/lib/company-color";
import { categoryToSlug, isTopicCategory } from "@/lib/feed-filters";
import { Container } from "@/components/container";
import { Footer } from "@/components/footer";
import { CompanyAvatar } from "@/components/company-avatar";
import { PostActionBar } from "@/components/post-action-bar";
import { PostCard } from "@/components/post-card";

export const revalidate = 3600;

type Params = Promise<{ slug: string }>;

function formatFullDate(dateString: string): string {
  try {
    const parsed = new Date(dateString);
    if (isNaN(parsed.getTime())) return "Recent";
    return parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recent";
  }
}

function getTagHref(tag: string): string {
  if (isTopicCategory(tag)) {
    return `/category/${categoryToSlug(tag)}`;
  }
  return `/?q=${encodeURIComponent(tag)}`;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = await findPostBySlug(slug);
  if (!post) return {};

  const companyName = (post.company || post.companies)?.name || "Engineering";
  const title = `${post.title} — ${companyName} | Internals`;
  const description = post.summary;
  const path = `/post/${post.slug}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      title,
      description,
      url: path,
      publishedTime: post.published_at,
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PostPreviewPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = await findPostBySlug(slug);
  if (!post) notFound();

  const company = post.company || post.companies;
  const companyName = company?.name || "Engineering";
  const accentRgb = getCompanyAccentRgb(company?.slug, post.company_id, companyName);
  const safeSourceUrl =
    post.source_url && /^https?:\/\//i.test(post.source_url) ? post.source_url : "#";

  const related = await getRelatedPosts(post, 4).catch(() => []);
  const allSameCompany = related.length > 0 && related.every((r) => r.company_id === post.company_id);

  return (
    <main className="flex flex-1 flex-col justify-between">
      <Container
        size="default"
        className={
          related.length > 0
            ? "flex flex-1 flex-col pt-8 pb-0 sm:pt-10"
            : "flex flex-1 flex-col pt-8 pb-6 sm:pt-10"
        }
      >
        {/* Top Breadcrumb */}
        <div className="mb-5 flex items-center font-mono text-[11px] uppercase tracking-wider">
          <Link
            href="/"
            className="inline-flex items-center text-neutral-950/60 transition-colors hover:text-neutral-950 dark:text-white/60 dark:hover:text-white"
          >
            Back to feed
          </Link>
        </div>

        {/* Main Preview Card */}
        <article className="relative overflow-hidden rounded-sm border border-neutral-950/20 bg-white p-5 shadow-[0_1px_2px_rgba(10,10,10,0.06),0_4px_10px_rgba(10,10,10,0.03)] sm:p-7 dark:border-white/20 dark:bg-[#111111] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_20px_rgba(0,0,0,0.9)]">
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-16 sm:h-[76px] opacity-75 dark:opacity-50"
            style={{
              background: `linear-gradient(to top, rgba(${accentRgb}, 0.24) 0%, rgba(${accentRgb}, 0.08) 55%, transparent 100%)`,
            }}
            aria-hidden="true"
          />

          <div className="relative z-[1]">
            {/* Source Metadata Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-neutral-950/15 pb-3.5 font-mono text-xs dark:border-white/15">
              <div className="flex min-w-0 items-center gap-2.5">
                <CompanyAvatar
                  websiteUrl={company?.website_url}
                  companyName={companyName}
                  slug={company?.slug}
                  size="md"
                />
                {company?.slug ? (
                  <Link
                    href={`/?company=${encodeURIComponent(company.slug)}`}
                    className="truncate font-bold uppercase tracking-wider text-neutral-950 hover:underline dark:text-white"
                  >
                    {companyName}
                  </Link>
                ) : (
                  <span className="truncate font-bold uppercase tracking-wider text-neutral-950 dark:text-white">
                    {companyName}
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2 text-[11px] text-neutral-950/60 dark:text-white/60">
                <time dateTime={post.published_at}>
                  {formatFullDate(post.published_at)}
                </time>

                {post.read_time && (
                  <>
                    <span className="text-neutral-950/40 dark:text-white/40">·</span>
                    <span>{post.read_time}</span>
                  </>
                )}
              </div>
            </div>

            {/* Headline */}
            <h1 className="mt-5 text-2xl font-bold leading-tight tracking-tight text-neutral-950 sm:text-3xl dark:text-white">
              {post.title}
            </h1>

            {/* Summary */}
            <p className="mt-4 text-sm leading-relaxed text-neutral-950/75 sm:text-base dark:text-white/75">
              {post.summary}
            </p>

            {/* Topic / Signal Tags */}
            {post.tags && post.tags.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-1.5 font-mono text-[11px]">
                {post.tags.map((tag) => (
                  <li key={tag}>
                    <Link
                      href={getTagHref(tag)}
                      className="inline-flex h-6 items-center rounded-xs border border-neutral-950/20 bg-[#f4f3ef] px-2.5 font-bold uppercase tracking-wider text-neutral-950/75 transition-colors hover:border-neutral-950/50 hover:text-neutral-950 dark:border-white/20 dark:bg-[#080808] dark:text-white/75 dark:hover:border-white/50 dark:hover:text-white"
                    >
                      {tag}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {/* Actions */}
            <PostActionBar
              postId={post.id}
              postTitle={post.title}
              postSlug={post.slug}
              companyName={companyName}
              safeSourceUrl={safeSourceUrl}
              size="default"
            />
          </div>
        </article>

        {/* Related Articles */}
        {related.length > 0 && (
          <section
            aria-label="Related engineering posts"
            className="-mx-4 mt-10 flex-1 border-t border-neutral-950/15 bg-white/45 px-4 pt-5 pb-14 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_-2px_10px_rgba(10,10,10,0.025)] sm:-mx-6 sm:px-6 sm:pt-6 sm:pb-16 min-[928px]:rounded-t-sm min-[928px]:border-x dark:border-white/15 dark:bg-[#0c0c0c]/75 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]"
          >
            <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-wider text-neutral-950/60 dark:text-white/60">
              {allSameCompany ? `More from ${companyName}` : "Related engineering posts"}
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {related.map((item) => (
                <PostCard key={item.id} post={item} />
              ))}
            </div>
          </section>
        )}
      </Container>

      <Footer className={related.length > 0 ? "mt-0" : undefined} />
    </main>
  );
}
