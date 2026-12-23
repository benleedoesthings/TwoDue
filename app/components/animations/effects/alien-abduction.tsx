import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

export function AlienAbduction({ event }: { event: ActiveAnimationEvent }) {
  const { rowRect, taskTitle } = event;
  const duration = event.durationMs / 1000;
  const cx = Math.max(130, Math.min(window.innerWidth - 130, rowRect.x + rowRect.width / 2));
  const ufoY = Math.max(46, Math.min(rowRect.y - 165, window.innerHeight * 0.35));
  const beamHeight = Math.max(120, rowRect.y + rowRect.height - (ufoY + 42));

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Subtle night tint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.25, 0.25, 0] }}
        transition={{ duration, times: [0, 0.15, 0.8, 1] }}
        className="absolute inset-0 bg-indigo-950/65"
      />

      {/* Glowing green tractor beam */}
      <motion.div
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{
          scaleY: [0, 1, 1, 0],
          opacity: [0, 0.82, 0.65, 0],
        }}
        transition={{ duration: duration * 0.68, delay: 0.42, times: [0, 0.15, 0.82, 1] }}
        style={{
          left: cx - 105,
          top: ufoY + 48,
          width: 210,
          height: beamHeight,
          transformOrigin: "top center",
          clipPath: "polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)",
          background:
            "linear-gradient(180deg, rgba(74,222,128,0.88) 0%, rgba(16,185,129,0.38) 65%, rgba(74,222,128,0.08) 100%)",
        }}
        className="absolute"
      />

      {/* Task levitating up into the saucer */}
      <motion.div
        initial={{ x: cx - 115, y: rowRect.y, scale: 1, rotate: 0, opacity: 1 }}
        animate={{
          x: [cx - 115, cx - 115, cx - 115, cx - 115],
          y: [rowRect.y, rowRect.y - 12, ufoY + 34, ufoY + 12],
          scale: [1, 1.05, 0.4, 0],
          rotate: [0, -8, 12, 360],
          opacity: [1, 1, 0.9, 0],
        }}
        transition={{ duration: duration * 0.46, delay: 0.65, ease: "easeInOut" }}
        style={{ width: 230 }}
        className="absolute top-0 left-0 truncate rounded-xl border-2 border-emerald-400 bg-white px-4 py-2.5 text-center text-sm font-semibold text-zinc-900 shadow-[0_0_24px_rgba(74,222,128,0.8)] dark:bg-zinc-900 dark:text-emerald-100"
      >
        {taskTitle}
      </motion.div>

      {/* UFO saucer zooming in, hovering, then warping away */}
      <motion.div
        initial={{ x: -240, y: ufoY, rotate: -14, scale: 0.8 }}
        animate={{
          x: [-240, cx - 64, cx - 64, cx - 64, window.innerWidth + 260],
          y: [ufoY - 24, ufoY, ufoY - 8, ufoY + 4, ufoY - 60],
          rotate: [-14, 4, -4, 2, 18],
          scale: [0.8, 1.15, 1.15, 1.15, 0.75],
        }}
        transition={{ duration: duration * 0.96, times: [0, 0.18, 0.55, 0.78, 1], ease: "easeInOut" }}
        className="absolute top-0 left-0 flex flex-col items-center select-none"
      >
        <span className="text-[108px] leading-none drop-shadow-[0_0_32px_rgba(74,222,128,0.85)]">
          🛸
        </span>
      </motion.div>
    </div>
  );
}
