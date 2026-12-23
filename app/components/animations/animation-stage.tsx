import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { subscribeToAnimations, type ActiveAnimationEvent } from "~/lib/animation-bus";
import { ANIMATION_META } from "~/types/todo";
import { FrogInvasion } from "./effects/frog-invasion";
import { FlyingCow } from "./effects/flying-cow";
import { AbsoluteCinema } from "./effects/absolute-cinema";
import { BananaExplosion } from "./effects/banana-explosion";
import { DuckParade } from "./effects/duck-parade";
import { TaskLaunch } from "./effects/task-launch";
import { ChickenDance } from "./effects/chicken-dance";
import { ToiletFlush } from "./effects/toilet-flush";
import { GiganticFlex } from "./effects/gigantic-flex";
import { AlienAbduction } from "./effects/alien-abduction";
import { PotatoApproval } from "./effects/potato-approval";
import { NuclearCelebration } from "./effects/nuclear-celebration";

function renderEffect(event: ActiveAnimationEvent) {
  switch (event.animationId) {
    case "frog-invasion":
      return <FrogInvasion event={event} />;
    case "flying-cow":
      return <FlyingCow event={event} />;
    case "absolute-cinema":
      return <AbsoluteCinema event={event} />;
    case "banana-explosion":
      return <BananaExplosion event={event} />;
    case "duck-parade":
      return <DuckParade event={event} />;
    case "task-launch":
      return <TaskLaunch event={event} />;
    case "chicken-dance":
      return <ChickenDance event={event} />;
    case "toilet-flush":
      return <ToiletFlush event={event} />;
    case "gigantic-flex":
      return <GiganticFlex event={event} />;
    case "alien-abduction":
      return <AlienAbduction event={event} />;
    case "potato-approval":
      return <PotatoApproval event={event} />;
    case "nuclear-celebration":
      return <NuclearCelebration event={event} />;
  }
}

export function AnimationStage() {
  const [activeEvents, setActiveEvents] = useState<ActiveAnimationEvent[]>([]);
  const [latestToast, setLatestToast] = useState<ActiveAnimationEvent | null>(null);

  useEffect(() => {
    const timers = new Set<number>();

    const unsubscribe = subscribeToAnimations((event) => {
      setActiveEvents((prev) => [...prev, event]);
      setLatestToast(event);

      const timerId = window.setTimeout(() => {
        timers.delete(timerId);
        setActiveEvents((prev) => prev.filter((item) => item.instanceId !== event.instanceId));
        setLatestToast((prev) => (prev?.instanceId === event.instanceId ? null : prev));
      }, event.durationMs + 80);
      timers.add(timerId);
    });

    return () => {
      unsubscribe();
      for (const timerId of timers) {
        window.clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {activeEvents.map((event) => (
        <div key={event.instanceId} className="absolute inset-0">
          {renderEffect(event)}
        </div>
      ))}

      <AnimatePresence mode="wait">
        {latestToast && (
          <motion.div
            key={latestToast.instanceId}
            initial={{ opacity: 0, y: 24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2.5 rounded-full border border-white/15 bg-zinc-950/90 px-4 py-2 text-sm text-white shadow-2xl backdrop-blur-md"
          >
            <span className="text-lg leading-none">
              {ANIMATION_META[latestToast.animationId].emoji}
            </span>
            <span className="font-bold tracking-tight uppercase">
              {ANIMATION_META[latestToast.animationId].label}
            </span>
            <span className="hidden text-zinc-400 sm:inline">—</span>
            <span className="hidden text-xs text-zinc-300 sm:inline">
              {ANIMATION_META[latestToast.animationId].subtitle}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
