"use client";

import type React from "react";
import { useRef, useState } from "react";
import { DitherFlower } from "@/components/dither-flower";
import { PixelButterfly } from "@/components/pixel-butterfly";

export function Hero() {
  const flowerBoxRef = useRef<HTMLDivElement>(null);
  const [flowerHovered, setFlowerHovered] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = flowerBoxRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;

    const inside =
      e.clientX >= rect.left - 24 &&
      e.clientX <= rect.right + 28 &&
      e.clientY >= rect.top - 16 &&
      e.clientY <= rect.bottom;

    if (inside !== flowerHovered) {
      setFlowerHovered(inside);
    }
  };

  const handlePointerLeave = () => {
    if (flowerHovered) setFlowerHovered(false);
  };

  return (
    <header
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex flex-col justify-center pb-8 pt-4 sm:pb-11 sm:pt-6"
    >
      <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-neutral-950 sm:text-6xl lg:text-7xl dark:text-white leading-[1.04]">
        Engineering Blogs, Without the Noise
      </h1>
      <p className="mt-5 max-w-2xl pr-24 font-mono text-xs leading-relaxed text-neutral-950/70 sm:pr-32 sm:text-sm sm:leading-relaxed md:max-w-[calc(100%-188px)] md:pr-0 lg:max-w-2xl dark:text-white/70">
        Stop checking dozens of company sites individually. Find technical blogs from top engineering teams, all in one place. Links straight to the source.
      </p>
      <div
        ref={flowerBoxRef}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-[100px] select-none sm:w-[132px] md:right-1 md:w-[200px] lg:right-2"
      >
        <DitherFlower className="block aspect-[200/285] h-auto w-full" />
        <PixelButterfly active={flowerHovered} flowerBoxRef={flowerBoxRef} />
      </div>
    </header>
  );
}
