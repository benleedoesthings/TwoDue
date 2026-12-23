import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

const BUBBLES = [
  { x: -38, delay: 1.05, size: "text-3xl" },
  { x: 28, delay: 1.18, size: "text-2xl" },
  { x: -12, delay: 1.28, size: "text-4xl" },
  { x: 46, delay: 1.36, size: "text-2xl" },
  { x: 4, delay: 1.44, size: "text-3xl" },
];

export function ToiletFlush({ event }: { event: ActiveAnimationEvent }) {
  const { rowRect, taskTitle } = event;
  const duration = event.durationMs / 1000;
  const cx = Math.max(115, Math.min(window.innerWidth - 115, rowRect.x + rowRect.width / 2));
  const cy = Math.max(115, Math.min(window.innerHeight - 115, rowRect.y + rowRect.height / 2));

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Porcelain rim & swirling blue vortex */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.08, 1, 0], opacity: [0, 1, 1, 0] }}
        transition={{ duration: duration * 0.94, times: [0, 0.14, 0.82, 1] }}
        style={{ left: cx - 104, top: cy - 104 }}
        className="absolute flex h-52 w-52 items-center justify-center rounded-full border-[12px] border-zinc-100 bg-sky-200 shadow-[0_18px_45px_rgba(14,165,233,0.45),inset_0_0_32px_rgba(2,132,199,0.55)] dark:border-zinc-200"
      >
        {/* Spinning water spiral */}
        <motion.div
          animate={{ rotate: 1440 }}
          transition={{ duration: duration * 0.9, ease: "easeIn" }}
          className="flex h-40 w-40 items-center justify-center rounded-full"
          style={{
            background:
              "repeating-conic-gradient(from 0deg, #0284c7 0deg 32deg, #38bdf8 32deg 64deg, #e0f2fe 64deg 80deg)",
          }}
        >
          <div className="h-10 w-10 rounded-full bg-sky-950/90 shadow-inner" />
        </motion.div>
      </motion.div>

      {/* Task spiraling down the drain */}
      <motion.div
        initial={{ scale: 1, rotate: 0, opacity: 1 }}
        animate={{
          scale: [1, 0.92, 0.52, 0.18, 0],
          rotate: [0, 180, 540, 960, 1440],
          opacity: [1, 1, 0.95, 0.6, 0],
        }}
        transition={{ duration: duration * 0.64, delay: 0.12, ease: "easeIn" }}
        style={{
          left: cx - 110,
          top: cy - 22,
          width: 220,
        }}
        className="absolute truncate rounded-xl border border-sky-400 bg-white px-4 py-2.5 text-center text-sm font-semibold text-zinc-900 shadow-lg dark:bg-zinc-900 dark:text-zinc-50"
      >
        {taskTitle}
      </motion.div>

      {/* Spinning toilet paper cameo */}
      <motion.span
        initial={{ scale: 0, rotate: -40, opacity: 0, y: 0 }}
        animate={{ scale: [0, 1.3, 1.1, 0], rotate: [0, 360], y: [-12, -88, -110], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.5, delay: 0.25 }}
        style={{ left: cx + 52, top: cy - 72 }}
        className="absolute text-5xl select-none drop-shadow-md"
      >
        🧻
      </motion.span>

      {/* Rising bubbles */}
      {BUBBLES.map((b) => (
        <motion.span
          key={b.delay}
          initial={{ y: 0, opacity: 0, scale: 0.4 }}
          animate={{ y: -95, opacity: [0, 1, 0], scale: [0.4, 1.2, 0.8] }}
          transition={{ duration: 0.85, delay: b.delay, ease: "easeOut" }}
          style={{ left: cx + b.x, top: cy - 10 }}
          className={`absolute select-none ${b.size}`}
        >
          🫧
        </motion.span>
      ))}
    </div>
  );
}
