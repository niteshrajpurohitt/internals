import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/container";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  title: "Privacy Policy — Internals",
  description: "Privacy Policy and data practices for Internals.",
};

export default function PrivacyPage() {
  return (
    <main className="flex flex-1 flex-col justify-between">
      <Container size="default" className="flex flex-1 flex-col pt-7 pb-0 sm:pt-9">
        {/* Navigation link */}
        <div className="mb-5 flex items-center font-mono text-[11px] uppercase tracking-wider">
          <Link
            href="/"
            className="inline-flex items-center text-neutral-950/60 transition-colors hover:text-neutral-950 dark:text-white/60 dark:hover:text-white"
          >
            Back to home
          </Link>
        </div>

        {/* Title */}
        <header className="pb-7 sm:pb-8">
          <h1 className="text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
            Privacy Policy
          </h1>
          <p className="mt-2 font-mono text-xs text-neutral-950/60 dark:text-white/60">
            Last updated: October 2026
          </p>
        </header>

        {/* Framed Legal Content */}
        <article className="-mx-4 flex-1 border-t border-neutral-950/15 bg-white/45 px-4 pt-6 pb-14 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_-2px_10px_rgba(10,10,10,0.025)] sm:-mx-6 sm:px-6 sm:pt-8 sm:pb-16 min-[928px]:rounded-t-sm min-[928px]:border-x dark:border-white/15 dark:bg-[#0c0c0c]/75 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]">
          <div className="space-y-6 font-sans text-sm leading-relaxed text-neutral-950/80 dark:text-white/80">
            <section className="space-y-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-950 dark:text-white">
                1. Overview &amp; Zero Tracking
              </h2>
              <p>
                Internals is an engineering blog discovery platform built with privacy by default. We do
                not use third-party advertising trackers, marketing pixels, or telemetry brokers. You can
                browse, search, and filter technical articles completely anonymously without creating an
                account.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-950 dark:text-white">
                2. Information We Collect
              </h2>
              <p>
                We only collect personal information if you explicitly choose to sign in to sync your saved
                bookmarks:
              </p>
              <ul className="list-inside list-disc space-y-1.5 pl-2 font-sans text-xs sm:text-sm text-neutral-950/70 dark:text-white/70">
                <li>
                  <strong>Account Identification:</strong> When signing in through GitHub or Google OAuth,
                  we receive your email address and authentication ID provided by the respective OAuth
                  provider via Supabase Auth.
                </li>
                <li>
                  <strong>Reading Bookmarks:</strong> We store the post IDs of articles you choose to bookmark
                  so they sync across your browsers and devices.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-950 dark:text-white">
                3. How We Use Information
              </h2>
              <p>
                Any data collected is used solely to authenticate your account and persist your private
                bookmarks list. We never sell, rent, or share personal data with advertisers or third
                parties. We do not send marketing newsletters or unsolicited emails.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-950 dark:text-white">
                4. Third-Party Links &amp; Publishers
              </h2>
              <p>
                Internals operates strictly as a directory. When you click an article link, you navigate
                directly to the original publisher’s website (e.g., cloudflare.com, openai.com). Once you
                leave Internals, the privacy practices of that third-party publisher govern your visit.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-950 dark:text-white">
                5. Data Retention &amp; Deletion
              </h2>
              <p>
                You can sign out at any time. If you wish to delete your account and all associated
                bookmarks permanently from our database, please reach out or open a request on our GitHub
                repository.
              </p>
            </section>
          </div>
        </article>
      </Container>
      <Footer className="mt-0" />
    </main>
  );
}
