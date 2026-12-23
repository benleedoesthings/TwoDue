import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

const SPARKLES = [
  { dx: -115, dy: -60, delay: 0.25 },
  { dx: 115, dy: -60, delay: 0.3 },
  { dx: -85, dy: 52, delay: 0.4 },
  { dx: 85, dy: 52, delay: 0.45 },
  { dx: 0, dy: -82, delay: 0.35 },
];

export function GiganticFlex({ event }: { event: ActiveAnimationEvent }) {
  const { rowRect } = event;
  const duration = event.durationMs / 1000;
  // Clamp anchor so both muscular arms stay visibly on screen
  const cx = Math.max(165, Math.min(window.innerWidth - 165, rowRect.x + rowRect.width / 2));
  const cy = Math.max(120, Math.min(window.innerHeight - 120, rowRect.y + rowRect.height / 2));

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Anime radial energy burst */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.5, 1.85], opacity: [0, 0.5, 0] }}
        transition={{ duration: 0.95, delay: 0.12 }}
        style={{
          left: cx - 180,
          top: cy - 180,
          background:
            "repeating-conic-gradient(from 0deg, rgba(250,204,21,0.55) 0deg 8deg, transparent 8deg 24deg)",
        }}
        className="absolute h-[360px] w-[360px] rounded-full"
      />

      {/* Golden sparkles */}
      {SPARKLES.map((s, i) => (
        <motion.span
          key={i}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.5, 0], opacity: [0, 1, 0], rotate: 90 }}
          transition={{ duration: 0.85, delay: s.delay }}
          style={{ left: cx + s.dx - 16, top: cy + s.dy - 16 }}
          className="absolute text-3xl select-none"
        >
          ✨
        </motion.span>
      ))}

      {/* Left colossal bicep */}
      <motion.div
        initial={{ x: cx - 32, y: cy - 64, scale: 0, rotate: 40, opacity: 0 }}
        animate={{
          x: [cx - 32, cx - 156, cx - 162, cx - 156, cx - 32],
          y: cy - 64,
          scale: [0, 1.35, 1.52, 1.38, 0],
          rotate: [40, -12, -4, -12, 30],
          opacity: [0, 1, 1, 1, 0],
        }}
        transition={{ duration: duration * 0.88, times: [0, 0.22, 0.5, 0.78, 1], ease: "easeOut" }}
        style={{ transformOrigin: "right center" }}
        className="absolute top-0 left-0 select-none text-[112px] leading-none drop-shadow-[0_12px_24px_rgba(245,158,11,0.55)]"
      >
        <span className="inline-block -scale-x-100">💪</span>
      </motion.div>

      {/* Right colossal bicep */}
      <motion.div
        initial={{ x: cx - 80, y: cy - 64, scale: 0, rotate: -40, opacity: 0 }}
        animate={{
          x: [cx - 80, cx + 44, cx + 50, cx + 44, cx - 80],
          y: cy - 64,
          scale: [0, 1.35, 1.52, 1.38, 0],
          rotate: [-40, 12, 4, 12, -30],
          opacity: [0, 1, 1, 1, 0],
        }}
        transition={{ duration: duration * 0.88, times: [0, 0.22, 0.5, 0.78, 1], ease: "easeOut" }}
        style={{ transformOrigin: "left center" }}
        className="absolute top-0 left-0 select-none text-[112px] leading-none drop-shadow-[0_12px_24px_rgba(245,158,11,0.55)]"
      >
        💪
      </motion.div>

      {/* Impact banner */}
      <motion.div
        initial={{ scale: 0, y: 12, opacity: 0 }}
        animate={{ scale: [0, 1.25, 1, 0.85], y: 0, opacity: [0, 1, 1, 0] }}
        transition={{ duration: duration * 0.78, delay: 0.16 }}
        style={{ left: cx, top: cy + 56 }}
        className="absolute -translate-x-1/2 rounded-full border-2 border-amber-500 bg-zinc-950 px-4 py-1 text-sm font-black tracking-widest text-amber-300 uppercase shadow-xl"
      >
        SO STRONG
      </motion.div>
    </div>
  );
}
