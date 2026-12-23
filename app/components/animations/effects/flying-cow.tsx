import { motion } from "motion/react";
import type { ActiveAnimationEvent } from "~/lib/animation-bus";

const MOOS = [
  { text: "MOO!", delay: 0.22, x: "22%", y: "44%", rotate: -14 },
  { text: "MOOOO!", delay: 0.55, x: "42%", y: "28%", rotate: 12 },
  { text: "WEEEE!", delay: 0.88, x: "62%", y: "46%", rotate: -8 },
  { text: "MOO!!", delay: 1.25, x: "78%", y: "24%", rotate: 16 },
];

export function FlyingCow({ event }: { event: ActiveAnimationEvent }) {
  const duration = event.durationMs / 1000;

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Speed wind streaks */}
      {[18, 32, 46, 62, 74].map((topPct, i) => (
        <motion.div
          key={topPct}
          initial={{ x: "-30vw", opacity: 0 }}
          animate={{ x: "130vw", opacity: [0, 0.7, 0] }}
          transition={{ duration: 0.9, delay: i * 0.18 + 0.15, ease: "easeInOut" }}
          style={{ top: `${topPct}%` }}
          className="absolute h-1 w-48 rounded-full bg-gradient-to-r from-transparent via-sky-300/80 to-white/90 blur-[1px]"
        />
      ))}

      {/* Trailing MOO! callouts */}
      {MOOS.map((moo) => (
        <motion.div
          key={moo.text + moo.delay}
          initial={{ scale: 0, opacity: 0, rotate: moo.rotate - 20 }}
          animate={{ scale: [0, 1.25, 1, 0.8], opacity: [0, 1, 1, 0], y: [0, -24, -40] }}
          transition={{ duration: 1.05, delay: moo.delay, ease: "easeOut" }}
          style={{ left: moo.x, top: moo.y }}
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zinc-900 bg-white px-4 py-1 text-lg font-black tracking-wide text-zinc-900 shadow-lg"
        >
          {moo.text}
        </motion.div>
      ))}

      {/* Spinning flying cow */}
      <motion.div
        initial={{ x: "-25vw", y: "66vh", rotate: 0, scale: 0.7 }}
        animate={{
          x: ["-25vw", "18vw", "52vw", "86vw", "125vw"],
          y: ["66vh", "22vh", "48vh", "18vh", "34vh"],
          rotate: [0, 360, 720, 1080, 1440],
          scale: [0.75, 1.25, 1.45, 1.15, 0.7],
        }}
        transition={{ duration: duration * 0.88, ease: "easeInOut" }}
        className="absolute top-0 left-0 flex items-center justify-center"
      >
        <div className="relative select-none drop-shadow-[0_18px_24px_rgba(0,0,0,0.3)]">
          <span className="text-[116px] leading-none sm:text-[148px]">🐄</span>
          <span className="absolute -right-6 -bottom-2 text-4xl">💨</span>
        </div>
      </motion.div>
    </div>
  );
}
