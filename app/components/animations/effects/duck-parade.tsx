import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

const DUCK_COUNT = 11;

export function DuckParade({ event }: { event: ActiveAnimationEvent }) {
  const duration = event.durationMs / 1000;

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Subtle ground strip for the parade */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.9, 0.9, 0] }}
        transition={{ duration, times: [0, 0.12, 0.85, 1] }}
        className="absolute bottom-14 left-0 right-0 h-3 bg-gradient-to-r from-transparent via-amber-400/40 to-transparent blur-sm"
      />

      {/* Parade row marching right-to-left (emoji faces left naturally) */}
      <motion.div
        initial={{ x: "110vw" }}
        animate={{ x: "-135vw" }}
        transition={{ duration: duration * 0.98, ease: "linear" }}
        className="absolute bottom-14 left-0 flex items-end gap-3 sm:gap-5"
      >
        {Array.from({ length: DUCK_COUNT }, (_, i) => {
          const isLeader = i === 0;
          return (
            <motion.div
              key={i}
              animate={{
                y: [0, -14, 0, -10, 0],
                rotate: [-6, 6, -6, 6, -6],
              }}
              transition={{
                duration: 0.48,
                repeat: Infinity,
                delay: i * 0.06,
                ease: "easeInOut",
              }}
              className="relative flex flex-col items-center select-none"
            >
              {isLeader && (
                <span className="-mb-3 text-3xl drop-shadow">👑</span>
              )}
              {i % 3 === 1 && (
                <motion.span
                  animate={{ y: [-6, -34], opacity: [0, 1, 0], x: [0, 8] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12 }}
                  className="absolute -top-8 text-xl font-bold text-amber-500"
                >
                  {i % 2 === 0 ? "♪" : "♫"}
                </motion.span>
              )}
              <span
                className={
                  isLeader
                    ? "text-7xl leading-none drop-shadow-md sm:text-8xl"
                    : "text-5xl leading-none drop-shadow-sm sm:text-6xl"
                }
              >
                {isLeader ? "🦆" : "🐤"}
              </span>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
