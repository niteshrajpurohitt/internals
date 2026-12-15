"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/lib/theme-context";

const W = 24;
const H = 22;

const BAYER8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
].map((row) => row.map((v) => v / 64));

function drawBayerButterfly(
  ctx: CanvasRenderingContext2D,
  flap: number,
  color: string
) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = color;

  const cx = 11.5;
  const f = Math.max(0.2, Math.min(1.0, flap));

  // Body & delicate antennae
  for (let y = 7; y <= 16; y++) {
    ctx.fillRect(11, y, 1, 1);
    if (y >= 8 && y <= 13) ctx.fillRect(12, y, 1, 1);
  }
  ctx.fillRect(11, 6, 1, 1);
  ctx.fillRect(10, 5, 1, 1);
  ctx.fillRect(9, 4, 1, 1);
  ctx.fillRect(13, 5, 1, 1);
  ctx.fillRect(14, 4, 1, 1);

  // Symmetric forewings & hindwings shaded in local wing coordinates
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - cx);
      if (dx < 1.2) continue;

      const sx = dx / f;
      const fx = (sx - 5.2) / 5.2;
      const fy = (y - 7.8 + sx * 0.28) / 4.2;
      const fd = fx * fx + fy * fy;

      const hx = (sx - 3.6) / 3.6;
      const hy = (y - 14.0) / 3.4;
      const hd = hx * hx + hy * hy;

      const d = Math.min(fd, hd);
      if (d <= 1.0) {
        if (d >= 0.62) {
          ctx.fillRect(x, y, 1, 1);
        } else {
          const tone = 0.62 - d * 0.25;
          const bx = Math.min(7, Math.floor(sx) % 8);
          if (tone > BAYER8[y % 8][bx]) {
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
  }
}

interface PixelButterflyProps {
  active: boolean;
  flowerBoxRef: React.RefObject<HTMLDivElement | null>;
}

export function PixelButterfly({ active, flowerBoxRef }: PixelButterflyProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();

  const activeRef = useRef(active);
  const themeRef = useRef(theme);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
    if (reducedMotion) return;

    let disposed = false;
    let raf = 0;
    let lastNow: number | null = null;
    let state: "idle" | "entering" | "hovering" | "leaving" = "idle";
    let leaveDelayRemaining = 0;

    let x = 0;
    let y = 0;
    let angle = -16;
    let wingPhase = 0;
    let flightTime = 0;

    const getHoverAndOffscreen = () => {
      const box = flowerBoxRef.current;
      if (!box) {
        return { baseHoverX: 118, baseHoverY: 22, offX: 460, offY: -30 };
      }
      const rect = box.getBoundingClientRect();
      // Gently suspended in the open air directly above the flower petals
      const baseHoverX = rect.width * 0.62 - W * 0.5;
      const baseHoverY = rect.height * 0.11 - H * 0.5;
      // Beyond the right edge of the browser viewport so entry never pops in
      const offX = Math.max(rect.width + 60, window.innerWidth - rect.left + 28);
      const offY = baseHoverY - 55;
      return { baseHoverX, baseHoverY, offX, offY };
    };

    const stopLoop = () => {
      if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      lastNow = null;
    };

    const tick = (now: number) => {
      raf = 0;
      if (disposed) return;

      const dt = lastNow === null ? 0.016 : Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;
      flightTime += dt;

      const { baseHoverX, baseHoverY, offX, offY } = getHoverAndOffscreen();
      const wantsActive = activeRef.current;

      // Lazy figure-8 drift target directly above the flower
      const hoverX = baseHoverX + Math.sin(flightTime * 0.95) * 18;
      const hoverY = baseHoverY + Math.sin(flightTime * 1.9) * 7;

      if (wantsActive) {
        leaveDelayRemaining = 0;
        if (state === "idle") {
          x = offX;
          y = offY;
          angle = -18;
          wingPhase = 0.4;
          state = "entering";
          canvas.style.opacity = "1";
        } else if (state === "leaving") {
          state = "entering";
        }
      } else {
        if (state === "entering" || state === "hovering") {
          if (leaveDelayRemaining <= 0) {
            leaveDelayRemaining = state === "hovering" ? 0.25 : 0.08;
          } else {
            leaveDelayRemaining -= dt;
            if (leaveDelayRemaining <= 0) {
              state = "leaving";
            }
          }
        }
      }

      if (state === "idle") {
        canvas.style.opacity = "0";
        stopLoop();
        return;
      }

      let flap = 0.85;

      if (state === "entering") {
        const dx = hoverX - x;
        const dy = hoverY - y;
        const dist = Math.hypot(dx, dy);

        if (dist < 4) {
          state = "hovering";
        } else {
          // Gentle, unhurried flight speed (~1.45 exponential chase, capped ~210px/s)
          const step = 1 - Math.exp(-1.45 * dt);
          let moveX = dx * step;
          let moveY = dy * step;
          const moveDist = Math.hypot(moveX, moveY);
          const maxMove = 210 * dt;
          if (moveDist > maxMove) {
            const scale = maxMove / moveDist;
            moveX *= scale;
            moveY *= scale;
          }
          x += moveX;
          y += moveY + Math.sin(flightTime * 6.5) * 0.35;
          angle += (-16 - angle) * (1 - Math.exp(-4.5 * dt));
          wingPhase += dt * 18.0;
          flap = 0.22 + 0.78 * Math.abs(Math.sin(wingPhase));
        }
      }

      if (state === "hovering") {
        const dx = hoverX - x;
        const dy = hoverY - y;
        const follow = 1 - Math.exp(-3.2 * dt);
        x += dx * follow;
        y += dy * follow;

        // Subtle banking tilt matching horizontal figure-8 direction
        const targetAngle = Math.cos(flightTime * 0.95) * 14 - 4;
        angle += (targetAngle - angle) * (1 - Math.exp(-4.5 * dt));
        wingPhase += dt * 16.5;
        flap = 0.24 + 0.76 * Math.abs(Math.sin(wingPhase));
      } else if (state === "leaving") {
        const targetX = offX + 16;
        const targetY = offY - 12;
        const dx = targetX - x;
        const dy = targetY - y;
        const step = 1 - Math.exp(-1.35 * dt);
        let moveX = dx * step;
        let moveY = dy * step;
        const moveDist = Math.hypot(moveX, moveY);
        const maxMove = 220 * dt;
        if (moveDist > maxMove) {
          const scale = maxMove / moveDist;
          moveX *= scale;
          moveY *= scale;
        }
        x += moveX;
        y += moveY + Math.sin(flightTime * 7.0) * 0.35;
        angle += (20 - angle) * (1 - Math.exp(-4.5 * dt));
        wingPhase += dt * 19.0;
        flap = 0.22 + 0.78 * Math.abs(Math.sin(wingPhase));

        if (x >= offX - 4) {
          state = "idle";
          canvas.style.opacity = "0";
          stopLoop();
          return;
        }
      }

      const color =
        themeRef.current === "dark"
          ? "rgba(255, 255, 255, 0.92)"
          : "rgba(10, 10, 10, 0.90)";

      drawBayerButterfly(ctx, flap, color);
      canvas.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(
        1
      )}px, 0) rotate(${angle.toFixed(1)}deg)`;

      raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (!disposed && raf === 0) {
        if (activeRef.current || state !== "idle") {
          raf = requestAnimationFrame(tick);
        }
      }
    };

    wakeRef.current = wake;
    if (activeRef.current) wake();

    return () => {
      disposed = true;
      wakeRef.current = null;
      stopLoop();
    };
  }, [flowerBoxRef]);

  useEffect(() => {
    activeRef.current = active;
    wakeRef.current?.();
  }, [active]);

  useEffect(() => {
    themeRef.current = theme;
    wakeRef.current?.();
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      aria-hidden="true"
      style={{
        imageRendering: "pixelated",
        opacity: 0,
        transformOrigin: "center bottom",
      }}
      className="pointer-events-none absolute left-0 top-0 h-[22px] w-[24px]"
    />
  );
}
