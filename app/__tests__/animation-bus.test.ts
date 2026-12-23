import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  drawNextAnimation,
  resetAnimationBag,
  subscribeToAnimations,
  triggerStupidAnimation,
} from "~/lib/animation-bus";
import { ALL_ANIMATION_IDS } from "~/types/todo";

describe("animation-bus", () => {
  beforeEach(() => {
    resetAnimationBag();
  });

  it("guarantees all 12 unique animations appear in every window of 12 draws", () => {
    for (let round = 0; round < 3; round++) {
      const drawn = Array.from({ length: ALL_ANIMATION_IDS.length }, () =>
        drawNextAnimation(),
      );
      expect(new Set(drawn).size).toBe(ALL_ANIMATION_IDS.length);
    }
  });

  it("never repeats the same animation back-to-back across deck reshuffles", () => {
    let previous = drawNextAnimation();
    for (let i = 0; i < 120; i++) {
      const current = drawNextAnimation();
      expect(current).not.toBe(previous);
      previous = current;
    }
  });

  it("broadcasts trigger events with coordinates and cleans up unsubscribed listeners", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToAnimations(listener);

    const emitted = triggerStupidAnimation({
      taskTitle: "Buy frogs",
      checkboxRect: { x: 10, y: 20, width: 18, height: 18 },
      rowRect: { x: 8, y: 16, width: 300, height: 48 },
      animationId: "frog-invasion",
    });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(emitted.animationId).toBe("frog-invasion");
    expect(emitted.checkboxRect).toEqual({ x: 10, y: 20, width: 18, height: 18 });
    expect(emitted.rowRect).toEqual({ x: 8, y: 16, width: 300, height: 48 });

    unsubscribe();
    triggerStupidAnimation({
      taskTitle: "Should not notify",
      checkboxRect: { x: 0, y: 0, width: 10, height: 10 },
      rowRect: { x: 0, y: 0, width: 100, height: 40 },
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
