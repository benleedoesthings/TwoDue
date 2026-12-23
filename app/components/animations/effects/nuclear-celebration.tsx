import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

interface CloudPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export function NuclearCelebration({ event }: { event: ActiveAnimationEvent }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ox = Math.max(120, Math.min(window.innerWidth - 120, event.checkboxRect.x + event.checkboxRect.width / 2));
  const oy = Math.max(200, Math.min(window.innerHeight - 60, event.checkboxRect.y + event.checkboxRect.height / 2));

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

    const colors = ["#fef08a", "#fde047", "#fb923c", "#f97316", "#ea580c", "#d6d3d1", "#78716c"];
    const puffs: CloudPuff[] = [];

    // Stem puffs
    for (let i = 0; i < 30; i++) {
      puffs.push({
        x: ox + (Math.random() - 0.5) * 42,
        y: oy - i * 4.5,
        vx: (Math.random() - 0.5) * 28,
        vy: -135 - Math.random() * 80,
        radius: 18 + Math.random() * 24,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0,
        maxLife: 2.3 + Math.random() * 0.6,
      });
    }

    // Mushroom cap billowing puffs
    for (let i = 0; i < 55; i++) {
      const spread = (Math.random() - 0.5) * 2;
      puffs.push({
        x: ox + spread * 24,
        y: oy - 120 + (Math.random() - 0.5) * 28,
        vx: spread * (105 + Math.random() * 90),
        vy: -115 - (1 - Math.abs(spread)) * 90 + Math.random() * 40,
        radius: 28 + Math.random() * 38,
        color: colors[Math.floor(Math.random() * 6)],
        life: 0,
        maxLife: 2.4 + Math.random() * 0.6,
      });
    }

    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;

    const draw = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (const p of puffs) {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.45, dt);
        p.vy *= Math.pow(0.42, dt);
        p.radius += 26 * dt;

        const progress = Math.min(1, p.life / p.maxLife);
        const alpha = progress < 0.7 ? 0.92 : Math.max(0, (1 - progress) / 0.3) * 0.92;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }

      if (elapsed < event.durationMs / 1000) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [event.durationMs, ox, oy]);

  return (
    <motion.div
      animate={{
        x: [0, -10, 10, -8, 8, -4, 4, 0],
        y: [0, 6, -6, 4, -4, 2, 0],
      }}
      transition={{ duration: 0.65, ease: "easeOut" }}
      className="absolute inset-0 overflow-hidden"
    >
      {/* Warm nuclear flash */}
      <motion.div
        initial={{ opacity: 0.9 }}
        animate={{ opacity: [0.9, 0.35, 0] }}
        transition={{ duration: 0.65, ease: "easeOut" }}
        className="absolute inset-0 bg-amber-100"
      />

      {/* Expanding ground shockwave ring */}
      <motion.div
        initial={{ scale: 0.1, opacity: 1 }}
        animate={{ scale: 9, opacity: 0 }}
        transition={{ duration: 0.95, ease: "easeOut" }}
        style={{ left: ox - 56, top: oy - 22 }}
        className="absolute h-11 w-28 rounded-full border-4 border-amber-300 bg-orange-400/30"
      />

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Center 💥 badge */}
      <motion.div
        initial={{ scale: 0, opacity: 1 }}
        animate={{ scale: [0, 1.8, 1.1, 0], opacity: [1, 1, 0.85, 0] }}
        transition={{ duration: 1.1, ease: "easeOut" }}
        style={{ left: ox - 44, top: oy - 165 }}
        className="absolute text-8xl select-none drop-shadow-xl"
      >
        💥
      </motion.div>
    </motion.div>
  );
}
