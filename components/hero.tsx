"use client";

import DecryptedText from "@/components/decrypted-text";

export function Hero() {
  return (
    <header className="flex flex-col justify-center pb-8 pt-4 sm:pb-11 sm:pt-6">
      <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-neutral-950 sm:text-6xl lg:text-7xl dark:text-white leading-[1.04]">
        Engineering Blogs,{" "}
        <DecryptedText
          text="Without the Noise"
          animateOn="hover"
          animateOnLoad={true}
          sequential={true}
          revealDirection="start"
          speed={45}
          useOriginalCharsOnly={false}
          characters="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*()_+"
          className="text-neutral-950 dark:text-white"
          encryptedClassName="text-neutral-950/40 dark:text-white/40"
          parentClassName="cursor-pointer"
        />
      </h1>
      <p className="mt-5 max-w-2xl font-mono text-xs leading-relaxed text-neutral-950/70 sm:text-sm sm:leading-relaxed dark:text-white/70">
        Stop checking dozens of company sites individually. Find technical blogs from top engineering teams, all in one place. Links straight to the source.
      </p>
    </header>
  );
}
