import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

export function AbsoluteCinema({ event }: { event: ActiveAnimationEvent }) {
  const duration = event.durationMs / 1000;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden">
      {/* Golden cinematic dim & god rays */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.82, 0.82, 0] }}
        transition={{ duration, times: [0, 0.14, 0.84, 1] }}
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,208,122,0.28)_0%,rgba(12,12,16,0.92)_68%)]"
      />

      {/* Top letterbox bar */}
      <motion.div
        initial={{ y: "-100%" }}
        animate={{ y: ["-100%", "0%", "0%", "-100%"] }}
        transition={{ duration, times: [0, 0.14, 0.86, 1], ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-0 left-0 right-0 h-[12vh] bg-black shadow-2xl"
      />

      {/* Bottom letterbox bar */}
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: ["100%", "0%", "0%", "100%"] }}
        transition={{ duration, times: [0, 0.14, 0.86, 1], ease: [0.22, 1, 0.36, 1] }}
        className="absolute bottom-0 left-0 right-0 h-[12vh] bg-black shadow-2xl"
      />

      {/* Center Moai + raised cinema palms */}
      <motion.div
        initial={{ opacity: 0, scale: 0.72, y: 40 }}
        animate={{
          opacity: [0, 1, 1, 0],
          scale: [0.72, 1.04, 1.08, 0.95],
          y: [40, 0, 0, 28],
        }}
        transition={{ duration, times: [0, 0.18, 0.82, 1], ease: "easeOut" }}
        className="relative z-10 flex w-full max-w-full flex-col items-center px-4"
      >
        <div className="relative flex items-center justify-center gap-1 sm:gap-5">
          {/* Left raised open palm */}
          <motion.span
            initial={{ rotate: -25, y: 40, opacity: 0 }}
            animate={{ rotate: [-25, -8, -4, -8], y: [40, -10, -14, -10], opacity: [0, 1, 1, 1] }}
            transition={{ duration: duration * 0.75, delay: 0.15 }}
            className="text-[clamp(2.75rem,14vw,6rem)] leading-none select-none drop-shadow-[0_10px_25px_rgba(255,220,140,0.45)]"
          >
            ✋
          </motion.span>

          {/* Giant nodding stone head */}
          <motion.span
            animate={{
              rotateX: [0, 20, -4, 18, 0],
              y: [0, 16, -2, 14, 0],
            }}
            transition={{
              duration: 1.9,
              delay: 0.35,
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "center 70%" }}
            className="text-[clamp(5.5rem,26vw,11.875rem)] leading-none select-none drop-shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
          >
            🗿
          </motion.span>

          {/* Right raised open palm */}
          <motion.span
            initial={{ rotate: 25, scaleX: -1, y: 40, opacity: 0 }}
            animate={{
              rotate: [25, 8, 4, 8],
              scaleX: -1,
              y: [40, -10, -14, -10],
              opacity: [0, 1, 1, 1],
            }}
            transition={{ duration: duration * 0.75, delay: 0.15 }}
            className="text-[clamp(2.75rem,14vw,6rem)] leading-none select-none drop-shadow-[0_10px_25px_rgba(255,220,140,0.45)]"
          >
            ✋
          </motion.span>
        </div>

        {/* Bold cinema subtitle */}
        <motion.div
          initial={{ opacity: 0, letterSpacing: "0.28em", y: 12 }}
          animate={{ opacity: [0, 1, 1, 0], letterSpacing: ["0.28em", "0.14em", "0.14em", "0.2em"], y: 0 }}
          transition={{ duration: duration * 0.9, delay: 0.2 }}
          className="mt-3 max-w-full text-center font-serif text-[clamp(1.25rem,6vw,3rem)] leading-tight font-bold text-amber-100 uppercase drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] sm:mt-4"
        >
          Absolute Cinema
        </motion.div>
      </motion.div>
    </div>
  );
}
