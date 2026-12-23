import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

export function TaskLaunch({ event }: { event: ActiveAnimationEvent }) {
  const { rowRect, taskTitle } = event;
  const duration = event.durationMs / 1000;
  const centerX = Math.max(120, Math.min(window.innerWidth - 120, rowRect.x + rowRect.width / 2));
  const cloneWidth = Math.max(220, Math.min(360, rowRect.width));

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Launch smoke ring at origin */}
      <motion.div
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.3, 2.6, 3.8], opacity: [0, 0.8, 0] }}
        transition={{ duration: 0.9, delay: 0.35 }}
        style={{ left: centerX - 60, top: rowRect.y + rowRect.height / 2 - 20 }}
        className="absolute h-10 w-32 rounded-full bg-zinc-200/80 blur-md dark:bg-zinc-400/50"
      />

      {/* Cloned task strapped to boosters */}
      <motion.div
        initial={{
          x: centerX - cloneWidth / 2,
          y: rowRect.y,
          scale: 1,
          rotate: 0,
          opacity: 1,
        }}
        animate={{
          x: [
            centerX - cloneWidth / 2,
            centerX - cloneWidth / 2 - 5,
            centerX - cloneWidth / 2 + 5,
            centerX - cloneWidth / 2 - 4,
            centerX - cloneWidth / 2 + 4,
            centerX - cloneWidth / 2,
            centerX - cloneWidth / 2,
          ],
          y: [
            rowRect.y,
            rowRect.y + 2,
            rowRect.y - 2,
            rowRect.y + 4,
            rowRect.y + 8,
            rowRect.y - 160,
            -window.innerHeight - 260,
          ],
          scale: [1, 1.02, 1.02, 1.04, 1.04, 0.9, 0.45],
          opacity: [1, 1, 1, 1, 1, 1, 0],
        }}
        transition={{
          duration: duration * 0.78,
          times: [0, 0.08, 0.16, 0.24, 0.32, 0.56, 1],
          ease: "easeIn",
        }}
        style={{ width: cloneWidth }}
        className="absolute top-0 left-0 flex flex-col items-center"
      >
        <div className="relative flex w-full items-center gap-2 rounded-xl border-2 border-orange-400 bg-white px-4 py-3 text-sm font-semibold text-zinc-900 shadow-[0_12px_40px_rgba(249,115,22,0.4)] dark:bg-zinc-900 dark:text-zinc-50">
          <span className="text-2xl -ml-2">🚀</span>
          <span className="truncate flex-1">{taskTitle}</span>
          <span className="text-2xl -mr-2">🚀</span>
        </div>

        {/* Fiery exhaust plume */}
        <motion.div
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: [0, 1.3, 2.2, 4.5], opacity: [0, 1, 1, 0.8] }}
          transition={{ duration: duration * 0.72, delay: 0.22 }}
          style={{ transformOrigin: "top center" }}
          className="mt-1 h-28 w-16 rounded-b-full bg-gradient-to-b from-yellow-200 via-orange-500 to-transparent blur-[2px]"
        />
      </motion.div>

      {/* Space twinkle at top */}
      <motion.div
        initial={{ scale: 0, opacity: 0, rotate: 0 }}
        animate={{ scale: [0, 2.4, 0], opacity: [0, 1, 0], rotate: 120 }}
        transition={{ duration: 0.65, delay: duration * 0.62 }}
        style={{ left: centerX - 24, top: 44 }}
        className="absolute text-5xl select-none"
      >
        ✨
      </motion.div>
    </div>
  );
}
