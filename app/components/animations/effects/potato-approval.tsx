import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

const TOTAL_DURATION_S = 4.23;

export function PotatoApproval({ event: _event }: { event: ActiveAnimationEvent }) {
  return (
    <div className="absolute inset-0 flex items-end justify-center overflow-hidden">
      <motion.div
        initial={{ y: 360, opacity: 0 }}
        animate={{
          y: [360, -18, 0, 0, 360],
          opacity: [0, 1, 1, 1, 0],
        }}
        transition={{
          duration: TOTAL_DURATION_S,
          times: [0, 0.132, 0.132, 0.9, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        className="relative mb-10 flex flex-col items-center select-none"
      >
        {/* Speech bubble */}
        <motion.div
          initial={{ scale: 0, opacity: 0, y: 12 }}
          animate={{ scale: [0, 1.12, 1, 1, 0.9], opacity: [0, 1, 1, 1, 0], y: 0 }}
          transition={{
            duration: TOTAL_DURATION_S - 0.38,
            delay: 0.38,
            times: [0, 0.08, 0.16, 0.88, 1],
          }}
          className="mb-2 rounded-2xl border-2 border-amber-700 bg-amber-50 px-5 py-2 text-lg font-black text-amber-950 shadow-xl"
        >
          Nice work, spud.
        </motion.div>

        <div className="relative flex items-center justify-center">
          {/* Gleaming anime sparkle */}
          <motion.span
            initial={{ scale: 0, rotate: 0, opacity: 0 }}
            animate={{ scale: [0, 1.8, 0], rotate: 180, opacity: [0, 1, 0] }}
            transition={{ duration: 0.85, delay: 0.65 }}
            className="absolute -top-4 left-4 text-4xl"
          >
            ✨
          </motion.span>

          {/* Giant wholesome potato */}
          <motion.span
            animate={{ rotate: [-4, 4, -2, 0] }}
            transition={{ duration: 1.2, delay: 0.3 }}
            className="text-[152px] leading-none drop-shadow-[0_18px_28px_rgba(120,53,15,0.4)] sm:text-[182px]"
          >
            🥔
          </motion.span>

          {/* Emphatic thumbs up */}
          <motion.span
            initial={{ scale: 0, rotate: -35, x: -30 }}
            animate={{
              scale: [0, 1.45, 1.22, 1.32, 1.2],
              rotate: [-35, 12, -4, 8, 0],
              x: [-30, 8, 0],
            }}
            transition={{ duration: 0.95, delay: 0.35, ease: "easeOut" }}
            className="absolute -right-12 bottom-6 text-[86px] leading-none drop-shadow-xl sm:-right-16 sm:text-[102px]"
          >
            👍
          </motion.span>
        </div>
      </motion.div>
    </div>
  );
}
