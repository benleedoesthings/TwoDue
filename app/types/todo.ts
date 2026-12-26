export type AnimationId =
  | "frog-invasion"
  | "flying-cow"
  | "absolute-cinema"
  | "banana-explosion"
  | "duck-parade"
  | "task-launch"
  | "chicken-dance"
  | "toilet-flush"
  | "gigantic-flex"
  | "alien-abduction"
  | "potato-approval"
  | "nuclear-celebration";

export interface AnimationMeta {
  emoji: string;
  label: string;
  subtitle: string;
  durationMs: number;
}

export const ALL_ANIMATION_IDS: AnimationId[] = [
  "frog-invasion",
  "flying-cow",
  "absolute-cinema",
  "banana-explosion",
  "duck-parade",
  "task-launch",
  "chicken-dance",
  "toilet-flush",
  "gigantic-flex",
  "alien-abduction",
  "potato-approval",
  "nuclear-celebration",
];

export const ANIMATION_META: Record<AnimationId, AnimationMeta> = {
  "frog-invasion": {
    emoji: "🐸",
    label: "Frog Invasion",
    subtitle: "100% chance of amphibians",
    durationMs: 3200,
  },
  "flying-cow": {
    emoji: "🐄",
    label: "Flying Cow",
    subtitle: "Mooooooving on up!",
    durationMs: 2800,
  },
  "absolute-cinema": {
    emoji: "🗿",
    label: "Absolute Cinema",
    subtitle: "A masterpiece of productivity",
    durationMs: 3300,
  },
  "banana-explosion": {
    emoji: "🍌",
    label: "Banana Explosion",
    subtitle: "Potassium overload achieved",
    durationMs: 3000,
  },
  "duck-parade": {
    emoji: "🦆",
    label: "Duck Parade",
    subtitle: "All your ducks are in a row",
    durationMs: 3400,
  },
  "task-launch": {
    emoji: "🚀",
    label: "Task Launch",
    subtitle: "To the moon!",
    durationMs: 2800,
  },
  "chicken-dance": {
    emoji: "🐔",
    label: "Chicken Dance",
    subtitle: "Maximum poultry enthusiasm",
    durationMs: 3000,
  },
  "toilet-flush": {
    emoji: "🧻",
    label: "Toilet Flush",
    subtitle: "Flushed into history",
    durationMs: 2800,
  },
  "gigantic-flex": {
    emoji: "💪",
    label: "Gigantic Flex",
    subtitle: "Light weight, baby!",
    durationMs: 2600,
  },
  "alien-abduction": {
    emoji: "🛸",
    label: "Alien Abduction",
    subtitle: "It's their problem now",
    durationMs: 3200,
  },
  "potato-approval": {
    emoji: "🥔",
    label: "Potato Approval",
    subtitle: "Spudtastic job",
    durationMs: 4400,
  },
  "nuclear-celebration": {
    emoji: "💥",
    label: "Nuclear Celebration",
    subtitle: "Completely proportionate reaction",
    durationMs: 3000,
  },
};

export type RecurrenceFrequency = "day" | "week" | "month";

/** 0 = Sunday, 1 = Monday, ..., 6 = Saturday (matches Date.getDay()) */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type MonthlyPattern =
  | { kind: "dayOfMonth"; day: number }
  | { kind: "nthWeekday"; ordinal: 1 | 2 | 3 | 4 | -1; weekday: Weekday };

export type RecurrenceEnd =
  | { kind: "never" }
  | { kind: "onDate"; date: string }
  | { kind: "afterCount"; count: number };

export interface TaskRecurrence {
  interval: number;
  frequency: RecurrenceFrequency;
  weekdays?: Weekday[];
  monthly?: MonthlyPattern;
  end: RecurrenceEnd;
  completedCount: number;
}

export interface TaskItem {
  id: string;
  listId: string;
  title: string;
  details?: string;
  dueDate?: string;
  dueTime?: string;
  recurrence?: TaskRecurrence;
  spawnedNextTaskId?: string;
  starred: boolean;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  order: number;
}

export interface TaskList {
  id: string;
  name: string;
  visibleOnBoard: boolean;
  createdAt: string;
  order: number;
}

export interface TwoDuePreferences {
  soundEnabled: boolean;
  theme: "light" | "dark" | "system";
}

export interface TwoDueState {
  version: 1;
  lists: TaskList[];
  tasks: TaskItem[];
  preferences: TwoDuePreferences;
}
