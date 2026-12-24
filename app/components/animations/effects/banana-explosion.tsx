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

    // Pre-render the banana emoji once onto an offscreen sprite canvas
    // so the animation loop only performs fast GPU-backed drawImage blits
    // instead of shaping & rasterizing color emoji text every frame.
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
      spriteCtx.fillText("🍌", spriteSize / 2, spriteSize / 2 + 2);
    };
    drawSprite();

    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.load) {
      void document.fonts
        .load(`72px "Noto Color Emoji"`, "🍌")
        .then(() => {
          if (!cancelled) drawSprite();
        })
        .catch(() => {});
    }

    const count = 210;
    const particles: BananaParticle[] = Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 180 + Math.random() * 880;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 220,
        size: 20 + Math.random() * 30,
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

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const fadeStart = event.durationMs / 1000 - 0.7;
      const alpha =
        elapsed > fadeStart ? Math.max(0, 1 - (elapsed - fadeStart) / 0.7) : 1;
      ctx.globalAlpha = alpha;

      const drag = Math.pow(0.88, dt);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.vy += 980 * dt;
        p.vx *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vr * dt;

        // Soft floor bounce
        const floorY = height - p.size * 0.4;
        if (p.y > floorY && p.vy > 0) {
          p.y = floorY;
          p.vy = -p.vy * 0.42;
          p.vx *= 0.85;
        }

        // Cull off-screen bananas
        if (p.x < -p.size || p.x > width + p.size || p.y < -p.size * 2) {
          continue;
        }

        const cos = Math.cos(p.rotation) * dpr;
        const sin = Math.sin(p.rotation) * dpr;
        const half = p.size * 0.5;
        ctx.setTransform(cos, sin, -sin, cos, p.x * dpr, p.y * dpr);
        ctx.drawImage(sprite, -half, -half, p.size, p.size);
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
