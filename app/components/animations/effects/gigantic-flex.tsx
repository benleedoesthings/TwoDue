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
  const isMobile = window.innerWidth < 640;
  const armSize = isMobile ? 80 : 112;
  const halfArm = armSize / 2;
  const spread = isMobile ? 0.72 : 1;
  const clampX = isMobile ? 120 : 165;
  const clampY = isMobile ? 96 : 120;
  const burstSize = isMobile ? 260 : 360;

  // Clamp anchor so both muscular arms stay visibly on screen
  const cx = Math.max(clampX, Math.min(window.innerWidth - clampX, rowRect.x + rowRect.width / 2));
  const cy = Math.max(clampY, Math.min(window.innerHeight - clampY, rowRect.y + rowRect.height / 2));

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Anime radial energy burst */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.5, 1.85], opacity: [0, 0.5, 0] }}
        transition={{ duration: 0.95, delay: 0.12 }}
        style={{
          left: cx - burstSize / 2,
          top: cy - burstSize / 2,
          width: burstSize,
          height: burstSize,
          background:
            "repeating-conic-gradient(from 0deg, rgba(250,204,21,0.55) 0deg 8deg, transparent 8deg 24deg)",
        }}
        className="absolute rounded-full"
      />

      {/* Golden sparkles */}
      {SPARKLES.map((s, i) => (
        <motion.span
          key={i}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, isMobile ? 1.2 : 1.5, 0], opacity: [0, 1, 0], rotate: 90 }}
          transition={{ duration: 0.85, delay: s.delay }}
          style={{
            left: cx + s.dx * spread - 14,
            top: cy + s.dy * spread - 14,
          }}
          className="absolute text-2xl select-none sm:text-3xl"
        >
          ✨
        </motion.span>
      ))}

      {/* Left colossal bicep */}
      <motion.div
        initial={{ x: cx - 32 * spread, y: cy - halfArm - 8, scale: 0, rotate: 40, opacity: 0 }}
        animate={{
          x: [
            cx - 32 * spread,
            cx - 156 * spread,
            cx - 162 * spread,
            cx - 156 * spread,
            cx - 32 * spread,
          ],
          y: cy - halfArm - 8,
          scale: [0, 1.35 * spread, 1.52 * spread, 1.38 * spread, 0],
          rotate: [40, -12, -4, -12, 30],
          opacity: [0, 1, 1, 1, 0],
        }}
        transition={{ duration: duration * 0.88, times: [0, 0.22, 0.5, 0.78, 1], ease: "easeOut" }}
        style={{ transformOrigin: "right center", fontSize: armSize }}
        className="absolute top-0 left-0 select-none leading-none drop-shadow-[0_12px_24px_rgba(245,158,11,0.55)]"
      >
        <span className="inline-block -scale-x-100">💪</span>
      </motion.div>

      {/* Right colossal bicep */}
      <motion.div
        initial={{ x: cx - armSize + 32 * spread, y: cy - halfArm - 8, scale: 0, rotate: -40, opacity: 0 }}
        animate={{
          x: [
            cx - armSize + 32 * spread,
            cx + 44 * spread,
            cx + 50 * spread,
            cx + 44 * spread,
            cx - armSize + 32 * spread,
          ],
          y: cy - halfArm - 8,
          scale: [0, 1.35 * spread, 1.52 * spread, 1.38 * spread, 0],
          rotate: [-40, 12, 4, 12, -30],
          opacity: [0, 1, 1, 1, 0],
        }}
        transition={{ duration: duration * 0.88, times: [0, 0.22, 0.5, 0.78, 1], ease: "easeOut" }}
        style={{ transformOrigin: "left center", fontSize: armSize }}
        className="absolute top-0 left-0 select-none leading-none drop-shadow-[0_12px_24px_rgba(245,158,11,0.55)]"
      >
        💪
      </motion.div>

      {/* Impact banner */}
      <motion.div
        initial={{ scale: 0, y: 12, opacity: 0 }}
        animate={{ scale: [0, 1.25, 1, 0.85], y: 0, opacity: [0, 1, 1, 0] }}
        transition={{ duration: duration * 0.78, delay: 0.16 }}
        style={{ left: cx, top: cy + 56 * spread }}
        className="absolute -translate-x-1/2 rounded-full border-2 border-amber-500 bg-zinc-950 px-3.5 py-1 text-xs font-black tracking-widest text-amber-300 uppercase shadow-xl sm:px-4 sm:text-sm"
      >
        SO STRONG
      </motion.div>
    </div>
  );
}
