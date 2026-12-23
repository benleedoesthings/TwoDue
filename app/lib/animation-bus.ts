import { ALL_ANIMATION_IDS, ANIMATION_META, type AnimationId } from "~/types/todo";

export interface RectLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ActiveAnimationEvent {
  instanceId: string;
  animationId: AnimationId;
  taskTitle: string;
  checkboxRect: RectLike;
  rowRect: RectLike;
  durationMs: number;
  createdAt: number;
}

export interface TriggerAnimationInput {
  taskTitle: string;
  checkboxRect: RectLike;
  rowRect: RectLike;
  animationId?: AnimationId;
}

type AnimationListener = (event: ActiveAnimationEvent) => void;

const listeners = new Set<AnimationListener>();
let bag: AnimationId[] = [];
let lastPlayedId: AnimationId | null = null;
let instanceCounter = 0;

function shuffle(items: AnimationId[]): AnimationId[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function refillBag(): void {
  const fresh = shuffle(ALL_ANIMATION_IDS);
  // Prevent back-to-back duplicate across deck boundary
  if (lastPlayedId && fresh.length > 1 && fresh[0] === lastPlayedId) {
    const swapIndex = 1 + Math.floor(Math.random() * (fresh.length - 1));
    [fresh[0], fresh[swapIndex]] = [fresh[swapIndex], fresh[0]];
  }
  bag = fresh;
}

export function drawNextAnimation(): AnimationId {
  if (bag.length === 0) {
    refillBag();
  }
  const next = bag.shift()!;
  lastPlayedId = next;
  return next;
}

export function resetAnimationBag(): void {
  bag = [];
  lastPlayedId = null;
}

export function subscribeToAnimations(listener: AnimationListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function triggerStupidAnimation(input: TriggerAnimationInput): ActiveAnimationEvent {
  const animationId = input.animationId ?? drawNextAnimation();
  const meta = ANIMATION_META[animationId];

  const event: ActiveAnimationEvent = {
    instanceId: `anim_${++instanceCounter}_${Date.now()}`,
    animationId,
    taskTitle: input.taskTitle,
    checkboxRect: {
      x: input.checkboxRect.x,
      y: input.checkboxRect.y,
      width: input.checkboxRect.width,
      height: input.checkboxRect.height,
    },
    rowRect: {
      x: input.rowRect.x,
      y: input.rowRect.y,
      width: input.rowRect.width,
      height: input.rowRect.height,
    },
    durationMs: meta.durationMs,
    createdAt: Date.now(),
  };

  for (const listener of listeners) {
    listener(event);
  }

  return event;
}
