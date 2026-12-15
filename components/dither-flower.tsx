"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/lib/theme-context";

const FLOWER_W = 170;
const FLOWER_H = 241;
// Extra headroom above and left of the flower so floating pollen has open space
const PAD_LEFT = 30;
const PAD_TOP = 44;
const CANVAS_W = FLOWER_W + PAD_LEFT; // 200
const CANVAS_H = FLOWER_H + PAD_TOP;  // 285

const POLLEN_COUNT = 48;
const BLOOM_DURATION_MS = 1050;

const FLOWER_VERT_SRC = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FLOWER_FRAG_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D u_tex;
uniform vec2 u_flowerSize;
uniform vec2 u_offset;
uniform vec3 u_color;
uniform float u_opacity;
uniform float u_bloom;
uniform float u_time;
uniform float u_waveActive;

float bayer2(vec2 p) {
  vec2 c = mod(floor(p), 2.0);
  return 2.0 * mod(c.x + c.y, 2.0) + c.y;
}

// Exact top-down 8x8 Bayer matrix matching the static PNG dithering phase
float bayer8(vec2 localCoord, vec2 flowerSize) {
  vec2 p = vec2(floor(localCoord.x), floor(flowerSize.y - localCoord.y));
  float v = 16.0 * bayer2(p)
          +  4.0 * bayer2(floor(p * 0.5))
          +        bayer2(floor(p * 0.25));
  return v / 64.0;
}

void main() {
  vec2 localCoord = gl_FragCoord.xy - u_offset;
  if (
    localCoord.x < 0.0 ||
    localCoord.x >= u_flowerSize.x ||
    localCoord.y < 0.0 ||
    localCoord.y >= u_flowerSize.y
  ) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 uv = localCoord / u_flowerSize;
  vec2 sampleUv = uv;
  float bloomMask = 1.0;

  if (u_bloom < 0.999) {
    // Stage 1: stem grows upward from empty (y = 0) up to the flower base (y ~ 0.48)
    float stemReach = clamp(u_bloom / 0.38, 0.0, 1.0) * 0.50;
    float stemMask = smoothstep(uv.y, uv.y + 0.04, stemReach);

    // Stage 2: once stem reaches the base, bud opens outward from the calyx (0.46, 0.48)
    float headT = clamp((u_bloom - 0.34) / 0.66, 0.0, 1.0);
    float headEase = 1.0 - pow(1.0 - headT, 3.0);
    vec2 center = vec2(0.46, 0.48);
    float scale = mix(2.1, 1.0, headEase);

    vec2 bloomUv = center + (uv - center) * scale;
    float headWeight = smoothstep(0.38, 0.48, uv.y);
    sampleUv = mix(uv, bloomUv, headWeight);

    float dist = length(uv - center);
    float radialMask = smoothstep(dist, dist + 0.08, headEase * 0.80);
    bloomMask = max(stemMask * (1.0 - headWeight), radialMask);

    if (
      sampleUv.x < 0.0 ||
      sampleUv.x > 1.0 ||
      sampleUv.y < 0.0 ||
      sampleUv.y > 1.0
    ) {
      gl_FragColor = vec4(0.0);
      return;
    }
  }

  float baseLuma = texture2D(u_tex, sampleUv).r;
  float luma = baseLuma * bloomMask;

  // Subtle traveling light wave across the petals without moving any pixels
  if (u_waveActive > 0.5 && baseLuma > 0.06 && u_bloom > 0.65) {
    float waveGate = smoothstep(0.65, 1.0, u_bloom);
    float petalMask = smoothstep(0.36, 0.54, uv.y);
    float phase = uv.y * 4.8 + uv.x * 2.0 - u_time * 1.15;
    float wave = pow(0.5 + 0.5 * sin(phase), 2.0);
    luma += (wave - 0.45) * 0.048 * petalMask * waveGate;
  }

  float threshold = bayer8(localCoord, u_flowerSize);

  if (baseLuma <= 0.06 || luma <= threshold) {
    gl_FragColor = vec4(0.0);
    return;
  }

  gl_FragColor = vec4(u_color * u_opacity, u_opacity);
}
`;

const POLLEN_VERT_SRC = `
attribute vec4 a_particle; // x, y in canvas pixels, alpha, size (1.0 or 2.0)
uniform vec2 u_resolution;
varying float v_alpha;

void main() {
  float snapOffset = a_particle.w >= 1.5 ? 0.0 : 0.5;
  vec2 snapped = floor(a_particle.xy) + snapOffset;
  vec2 clip = (snapped / u_resolution) * 2.0 - 1.0;
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = a_particle.w;
  v_alpha = a_particle.z;
}
`;

const POLLEN_FRAG_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 u_color;
varying float v_alpha;

void main() {
  gl_FragColor = vec4(u_color * v_alpha, v_alpha);
}
`;

interface PollenSeed {
  originX: number;
  originY: number;
  rise: number;
  windX: number;
  swayAmp: number;
  swayFreq: number;
  duration: number;
  phase: number;
  twinklePhase: number;
  size: number;
}

function buildPollenSeeds(img: HTMLImageElement): PollenSeed[] {
  const candidates: Array<{ x: number; y: number }> = [];
  const off = document.createElement("canvas");
  off.width = FLOWER_W;
  off.height = FLOWER_H;
  const ctx = off.getContext("2d");

  if (ctx) {
    ctx.drawImage(img, 0, 0, FLOWER_W, FLOWER_H);
    const { data } = ctx.getImageData(0, 0, FLOWER_W, FLOWER_H);
    for (let y = 10; y < 145; y += 3) {
      for (let x = 14; x < FLOWER_W - 8; x += 3) {
        const luma = data[(y * FLOWER_W + x) * 4];
        if (luma >= 125) {
          candidates.push({
            x: PAD_LEFT + x,
            y: FLOWER_H - 1 - y,
          });
        }
      }
    }
  }

  const rand = (seed: number) => {
    const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return s - Math.floor(s);
  };

  const seeds: PollenSeed[] = [];
  for (let i = 0; i < POLLEN_COUNT; i++) {
    const pick =
      candidates.length > 0
        ? candidates[Math.floor(rand(i + 1) * candidates.length)]
        : { x: PAD_LEFT + 70 + rand(i + 2) * 50, y: 155 + rand(i + 3) * 45 };

    seeds.push({
      originX: pick.x,
      originY: pick.y,
      rise: 24 + rand(i + 11) * 32,
      windX: -16 + rand(i + 23) * 22,
      swayAmp: 2.5 + rand(i + 37) * 5.5,
      swayFreq: 1.0 + rand(i + 49) * 1.2,
      duration: 4.5 + rand(i + 61) * 3.5,
      phase: i / POLLEN_COUNT + rand(i + 73) * 0.03,
      twinklePhase: rand(i + 89) * Math.PI * 2,
      size: rand(i + 97) > 0.3 ? 2.0 : 1.0,
    });
  }

  return seeds;
}

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const pendingReleases = new WeakMap<HTMLCanvasElement, number>();

export function DitherFlower({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  const [webglFailed, setWebglFailed] = useState(false);
  const themeRef = useRef(theme);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const pending = pendingReleases.get(canvas);
    if (pending !== undefined) {
      window.clearTimeout(pending);
      pendingReleases.delete(canvas);
    }

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    });

    if (!gl) {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const linkProgram = (vertSrc: string, fragSrc: string) => {
      const v = compileShader(gl.VERTEX_SHADER, vertSrc);
      const f = compileShader(gl.FRAGMENT_SHADER, fragSrc);
      const prog = gl.createProgram();
      if (!v || !f || !prog) {
        if (v) gl.deleteShader(v);
        if (f) gl.deleteShader(f);
        if (prog) gl.deleteProgram(prog);
        return null;
      }
      gl.attachShader(prog, v);
      gl.attachShader(prog, f);
      gl.linkProgram(prog);
      gl.deleteShader(v);
      gl.deleteShader(f);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return null;
      }
      return prog;
    };

    const flowerProg = linkProgram(FLOWER_VERT_SRC, FLOWER_FRAG_SRC);
    const pollenProg = linkProgram(POLLEN_VERT_SRC, POLLEN_FRAG_SRC);
    if (!flowerProg || !pollenProg) {
      if (flowerProg) gl.deleteProgram(flowerProg);
      if (pollenProg) gl.deleteProgram(pollenProg);
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );

    const pollenBuffer = gl.createBuffer();
    const pollenData = new Float32Array(POLLEN_COUNT * 4);

    const flowerUni = {
      tex: gl.getUniformLocation(flowerProg, "u_tex"),
      flowerSize: gl.getUniformLocation(flowerProg, "u_flowerSize"),
      offset: gl.getUniformLocation(flowerProg, "u_offset"),
      color: gl.getUniformLocation(flowerProg, "u_color"),
      opacity: gl.getUniformLocation(flowerProg, "u_opacity"),
      bloom: gl.getUniformLocation(flowerProg, "u_bloom"),
      time: gl.getUniformLocation(flowerProg, "u_time"),
      waveActive: gl.getUniformLocation(flowerProg, "u_waveActive"),
      pos: gl.getAttribLocation(flowerProg, "a_position"),
    };

    const pollenUni = {
      resolution: gl.getUniformLocation(pollenProg, "u_resolution"),
      color: gl.getUniformLocation(pollenProg, "u_color"),
      particle: gl.getAttribLocation(pollenProg, "a_particle"),
    };

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const reducedMotion =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

    let disposed = false;
    let textureReady = false;
    let raf = 0;
    let inView = true;
    let visible = document.visibilityState === "visible";
    let seeds: PollenSeed[] = [];
    let startTime = performance.now();

    const renderFrame = (now: number) => {
      raf = 0;
      if (disposed || !textureReady || !visible || !inView) return;

      gl.viewport(0, 0, CANVAS_W, CANVAS_H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const isDark = themeRef.current === "dark";
      const r = isDark ? 1.0 : 0.0;
      const g = isDark ? 1.0 : 0.0;
      const b = isDark ? 1.0 : 0.0;
      const baseOpacity = 0.9;
      const pollenOpacityScale = 0.78;

      const elapsedMs = now - startTime;
      const elapsed = elapsedMs / 1000;
      const bloom = reducedMotion ? 1 : Math.min(1, elapsedMs / BLOOM_DURATION_MS);

      // 1. Stem-then-bloom Bayer flower with soft traveling petal light wave
      gl.useProgram(flowerProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
      gl.enableVertexAttribArray(flowerUni.pos);
      gl.vertexAttribPointer(flowerUni.pos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(flowerUni.tex, 0);
      gl.uniform2f(flowerUni.flowerSize, FLOWER_W, FLOWER_H);
      gl.uniform2f(flowerUni.offset, PAD_LEFT, 0);
      gl.uniform3f(flowerUni.color, r, g, b);
      gl.uniform1f(flowerUni.opacity, baseOpacity);
      gl.uniform1f(flowerUni.bloom, bloom);
      gl.uniform1f(flowerUni.time, elapsed);
      gl.uniform1f(flowerUni.waveActive, reducedMotion ? 0.0 : 1.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2. Ambient floating pollen gently ramping in as petals finish opening
      if (!reducedMotion && seeds.length > 0) {
        const pollenGate = smoothstep(0.65, 1.0, bloom);
        if (pollenGate > 0.001) {
          for (let i = 0; i < seeds.length; i++) {
            const s = seeds[i];
            const p = (elapsed / s.duration + s.phase) % 1;
            const easeY = 1 - Math.pow(1 - p, 1.35);
            const x =
              s.originX +
              s.windX * p +
              Math.sin(p * Math.PI * 2 * s.swayFreq + s.twinklePhase) * s.swayAmp;
            const y = s.originY + s.rise * easeY;

            const fadeIn = smoothstep(0.0, 0.16, p);
            const fadeOut = 1 - smoothstep(0.58, 1.0, p);
            const glint = 0.65 + 0.35 * Math.sin(elapsed * 3.2 + s.twinklePhase);
            const alpha =
              fadeIn * fadeOut * glint * baseOpacity * pollenOpacityScale * pollenGate;

            pollenData[i * 4] = x;
            pollenData[i * 4 + 1] = y;
            pollenData[i * 4 + 2] = alpha;
            pollenData[i * 4 + 3] = s.size;
          }

          gl.useProgram(pollenProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, pollenBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, pollenData, gl.DYNAMIC_DRAW);
          gl.enableVertexAttribArray(pollenUni.particle);
          gl.vertexAttribPointer(pollenUni.particle, 4, gl.FLOAT, false, 0, 0);

          gl.uniform2f(pollenUni.resolution, CANVAS_W, CANVAS_H);
          gl.uniform3f(pollenUni.color, r, g, b);
          gl.drawArrays(gl.POINTS, 0, seeds.length);
        }

        raf = requestAnimationFrame(renderFrame);
      }
    };

    const requestRender = () => {
      if (!disposed && textureReady && visible && inView && raf === 0) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    wakeRef.current = requestRender;

    const img = new Image();
    img.src = "/images/hero-flower-source.png";
    img.onload = () => {
      if (disposed) return;
      seeds = buildPollenSeeds(img);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      textureReady = true;
      startTime = performance.now();
      requestRender();
    };
    img.onerror = () => {
      if (!disposed) setWebglFailed(true);
    };

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      if (inView) {
        requestRender();
      } else if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    intersectionObserver.observe(canvas);

    const onVisibilityChange = () => {
      visible = document.visibilityState === "visible";
      if (visible) {
        requestRender();
      } else if (raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      disposed = true;
      wakeRef.current = null;
      cancelAnimationFrame(raf);
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);

      gl.deleteTexture(texture);
      gl.deleteBuffer(quadBuffer);
      gl.deleteBuffer(pollenBuffer);
      gl.deleteProgram(flowerProg);
      gl.deleteProgram(pollenProg);

      const releaseTimer = window.setTimeout(() => {
        if (pendingReleases.get(canvas) !== releaseTimer) return;
        pendingReleases.delete(canvas);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        canvas.width = 1;
        canvas.height = 1;
      }, 0);
      pendingReleases.set(canvas, releaseTimer);
    };
  }, []);

  useEffect(() => {
    themeRef.current = theme;
    wakeRef.current?.();
  }, [theme]);

  if (webglFailed) {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-flower-dither.png"
          alt=""
          width={FLOWER_W}
          height={FLOWER_H}
          draggable={false}
          style={{ imageRendering: "pixelated" }}
          className="ml-auto block h-auto w-[85%] opacity-85 invert dark:opacity-90 dark:invert-0"
        />
      </>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      style={{ imageRendering: "pixelated" }}
      className={className}
    />
  );
}
