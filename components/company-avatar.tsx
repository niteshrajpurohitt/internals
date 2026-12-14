"use client";

import { useState } from "react";
import { getCompanyDomain } from "@/lib/company-domain";

interface CompanyAvatarProps {
  websiteUrl?: string;
  companyName: string;
  slug?: string;
  size?: "sm" | "md";
}

export function CompanyAvatar({
  websiteUrl,
  companyName,
  slug,
  size = "sm",
}: CompanyAvatarProps) {
  const [hasError, setHasError] = useState(false);
  const domain = getCompanyDomain(websiteUrl, slug);
  const px = size === "md" ? 24 : 20;
  const boxClass =
    size === "md"
      ? "flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-950/20 bg-[#eeece6] dark:border-white/20 dark:bg-[#1a1a1a]"
      : "flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-950/20 bg-[#eeece6] dark:border-white/20 dark:bg-[#1a1a1a]";

  if (!domain || hasError) {
    return (
      <div className={boxClass}>
        <span className="font-mono text-[9px] font-bold text-neutral-950/70 dark:text-white/70">
          {companyName.charAt(0).toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <div className={boxClass}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/favicon?domain=${encodeURIComponent(domain)}`}
        alt=""
        width={px}
        height={px}
        loading="lazy"
        decoding="async"
        onError={() => setHasError(true)}
        className="h-full w-full rounded-full object-cover"
      />
    </div>
  );
}
