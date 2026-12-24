import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

interface FrogParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vr: number;
  bounces: number;
  delay: number;
  scaleX: number;
  scaleY: number;
  hopping: boolean;
}

export function FrogInvasion({ event }: { event: ActiveAnimationEvent }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    // Pre-render the frog emoji once onto an offscreen sprite canvas
    const spriteSize = 96;
    const sprite = document.createElement("canvas");
    sprite.width = spriteSize;
    sprite.height = spriteSize;
    const spriteCtx = sprite.getContext("2d");
    const drawSprite = () => {
      if (!spriteCtx) return;
      spriteCtx.clearRect(0, 0, spriteSize, spriteSize);
      spriteCtx.textAlign = "center";
      spriteCtx.textBaseline = "middle";
      spriteCtx.font = `72px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      spriteCtx.fillText("🐸", spriteSize / 2, spriteSize / 2 + 2);
    };
    drawSprite();

    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.load) {
      void document.fonts
        .load(`72px "Noto Color Emoji"`, "🐸")
        .then(() => {
          if (!cancelled) drawSprite();
        })
        .catch(() => {});
    }

    const count = 58;
    const frogs: FrogParticle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: -50 - Math.random() * height * 0.55,
      vx: (Math.random() - 0.5) * 90,
      vy: 140 + Math.random() * 240,
      size: 28 + Math.random() * 34,
      rotation: (Math.random() - 0.5) * 1.4,
      vr: (Math.random() - 0.5) * 4.5,
      bounces: 0,
      delay: (i / count) * 0.85,
      scaleX: 1,
      scaleY: 1,
      hopping: false,
    }));

    const startTime = performance.now();
    let rafId = 0;

    let lastTime = startTime;
    const draw = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const fadeOut =
        elapsed > (event.durationMs - 550) / 1000
          ? Math.max(0, 1 - (elapsed - (event.durationMs - 550) / 1000) / 0.55)
          : 1;

      ctx.globalAlpha = fadeOut;
      const relax = Math.min(1, dt * 10);

      for (let i = 0; i < frogs.length; i++) {
        const f = frogs[i];
        if (elapsed < f.delay) continue;

        f.vy += 1250 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.rotation += f.vr * dt;

        // Relax squash/stretch
        f.scaleX += (1 - f.scaleX) * relax;
        f.scaleY += (1 - f.scaleY) * relax;

        const floorY = height - f.size * 0.45;
        if (f.y > floorY && f.bounces < 3) {
          f.y = floorY;
          f.vy = -(220 + Math.random() * 240) * Math.pow(0.72, f.bounces);
          f.vx = (f.vx >= 0 ? 1 : -1) * (90 + Math.random() * 140);
          f.vr = (Math.random() - 0.5) * 3.5;
          f.scaleX = 1.38;
          f.scaleY = 0.62;
          f.bounces += 1;
          f.hopping = true;
        }

        if (f.x < -f.size || f.x > width + f.size || f.y > height + f.size) {
          continue;
        }

        const angle = f.hopping ? f.rotation * 0.35 : f.rotation;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const half = f.size * 0.5;
        ctx.setTransform(
          cos * f.scaleX * dpr,
          sin * f.scaleX * dpr,
          -sin * f.scaleY * dpr,
          cos * f.scaleY * dpr,
          f.x * dpr,
          f.y * dpr,
        );
        ctx.drawImage(sprite, -half, -half, f.size, f.size);
      }

      if (elapsed < event.durationMs / 1000) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [event.durationMs]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Subtle rain tint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.2, 0.16, 0] }}
        transition={{ duration: event.durationMs / 1000, times: [0, 0.12, 0.8, 1] }}
        className="absolute inset-0 bg-emerald-950/50"
      />

      {/* Storm clouds across top */}
      <motion.div
        initial={{ y: -90, opacity: 0 }}
        animate={{ y: [-90, -10, -10, -100], opacity: [0, 1, 1, 0] }}
        transition={{ duration: event.durationMs / 1000, times: [0, 0.14, 0.78, 1] }}
        className="absolute top-0 left-0 right-0 flex justify-around text-7xl select-none drop-shadow-lg"
      >
        <span>🌧️</span>
        <span>⛈️</span>
        <span>🌧️</span>
        <span>⛈️</span>
        <span>🌧️</span>
      </motion.div>

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
