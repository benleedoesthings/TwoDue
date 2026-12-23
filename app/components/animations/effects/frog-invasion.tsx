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
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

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

      ctx.clearRect(0, 0, width, height);

      const fadeOut =
        elapsed > (event.durationMs - 550) / 1000
          ? Math.max(0, 1 - (elapsed - (event.durationMs - 550) / 1000) / 0.55)
          : 1;

      ctx.globalAlpha = fadeOut;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (const f of frogs) {
        if (elapsed < f.delay) continue;

        f.vy += 1250 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.rotation += f.vr * dt;

        // Relax squash/stretch
        f.scaleX += (1 - f.scaleX) * Math.min(1, dt * 10);
        f.scaleY += (1 - f.scaleY) * Math.min(1, dt * 10);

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

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.hopping ? f.rotation * 0.35 : f.rotation);
        ctx.scale(f.scaleX, f.scaleY);
        ctx.font = `${Math.round(f.size)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.fillText("🐸", 0, 0);
        ctx.restore();
      }

      if (elapsed < event.durationMs / 1000) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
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
