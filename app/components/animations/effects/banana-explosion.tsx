import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

interface BananaParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vr: number;
  alpha: number;
}

export function BananaExplosion({ event }: { event: ActiveAnimationEvent }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const originX = event.checkboxRect.x + event.checkboxRect.width / 2;
  const originY = event.checkboxRect.y + event.checkboxRect.height / 2;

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

    const count = 210;
    const particles: BananaParticle[] = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 180 + Math.random() * 880;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 220,
        size: 18 + Math.random() * 28,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 16,
        alpha: 1,
      };
    });

    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;

    const draw = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const fadeStart = event.durationMs / 1000 - 0.7;

      for (const p of particles) {
        p.vy += 980 * dt;
        p.vx *= Math.pow(0.88, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vr * dt;

        // Soft floor bounce
        if (p.y > height - p.size * 0.4 && p.vy > 0) {
          p.y = height - p.size * 0.4;
          p.vy = -p.vy * 0.42;
          p.vx *= 0.85;
        }

        const alpha =
          elapsed > fadeStart ? Math.max(0, 1 - (elapsed - fadeStart) / 0.7) : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.font = `${Math.round(p.size)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.fillText("🍌", 0, 0);
        ctx.restore();
      }

      if (elapsed < event.durationMs / 1000) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [event.durationMs, originX, originY]);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Shockwave flash at checkbox origin */}
      <motion.div
        initial={{ scale: 0, opacity: 0.9 }}
        animate={{ scale: 14, opacity: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        style={{
          left: originX - 24,
          top: originY - 24,
        }}
        className="absolute h-12 w-12 rounded-full border-4 border-yellow-300 bg-yellow-300/50"
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
