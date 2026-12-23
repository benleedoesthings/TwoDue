import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

const FEATHERS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  return {
    id: i,
    tx: Math.cos(angle) * (150 + (i % 3) * 60),
    ty: Math.sin(angle) * (110 + (i % 2) * 55) - 30,
    rotate: (i % 2 === 0 ? 1 : -1) * (140 + i * 25),
    delay: 0.1 + (i % 5) * 0.14,
  };
});

export function ChickenDance({ event }: { event: ActiveAnimationEvent }) {
  const duration = event.durationMs / 1000;

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
      {/* Subtle pulsing disco backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{
          opacity: [0, 0.35, 0.25, 0.35, 0.25, 0],
          backgroundColor: [
            "rgba(236,72,153,0.45)",
            "rgba(250,204,21,0.45)",
            "rgba(59,130,246,0.45)",
            "rgba(34,197,94,0.45)",
            "rgba(168,85,247,0.45)",
            "rgba(0,0,0,0)",
          ],
        }}
        transition={{ duration, ease: "linear" }}
        className="absolute inset-0"
      />

      {/* Disco ball */}
      <motion.div
        initial={{ y: -90, opacity: 0 }}
        animate={{ y: [-90, 20, 20, -90], rotate: [0, 360], opacity: [0, 1, 1, 0] }}
        transition={{ duration, times: [0, 0.15, 0.85, 1] }}
        className="absolute top-0 text-6xl select-none drop-shadow-xl"
      >
        🪩
      </motion.div>

      {/* Flying feathers */}
      {FEATHERS.map((f) => (
        <motion.span
          key={f.id}
          initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
          animate={{
            x: [0, f.tx, f.tx * 1.2],
            y: [0, f.ty, f.ty + 120],
            scale: [0, 1.15, 0.7],
            opacity: [0, 1, 0],
            rotate: f.rotate,
          }}
          transition={{ duration: 1.4, delay: f.delay, ease: "easeOut" }}
          className="absolute text-3xl select-none"
        >
          🪶
        </motion.span>
      ))}

      {/* Aggressively enthusiastic chicken */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{
          scale: [0, 1.35, 1.1, 1.35, 1.1, 1.4, 0],
          scaleX: [1, -1, 1, -1, 1, -1, 1],
          scaleY: [1, 0.72, 1.28, 0.7, 1.3, 0.8, 1],
          rotate: [0, -18, 18, -24, 24, -14, 14, 0],
          y: [40, -36, 18, -48, 12, -36, 30],
          x: [0, -28, 28, -36, 36, -18, 0],
          opacity: [0, 1, 1, 1, 1, 1, 0],
        }}
        transition={{ duration: duration * 0.94, ease: "easeInOut" }}
        className="relative z-10 flex flex-col items-center select-none"
      >
        <span className="text-[148px] leading-none drop-shadow-[0_20px_30px_rgba(0,0,0,0.35)] sm:text-[184px]">
          🐔
        </span>
        <span className="mt-2 rounded-full bg-yellow-400 px-4 py-1 text-base font-black tracking-wider text-zinc-950 uppercase shadow-lg">
          BOK! BOK! BOK!
        </span>
      </motion.div>
    </div>
  );
}
