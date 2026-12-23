import type { TaskItem, TaskList, TwoDuePreferences, TwoDueState } from "~/types/todo";

export const STORAGE_KEY = "twodue:v1";
export const STATE_CHANGE_EVENT = "twodue:state-change";

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createSeedState(): TwoDueState {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  const myTasksId = "list_my_tasks";
  const errandsId = "list_errands";

  const lists: TaskList[] = [
    {
      id: myTasksId,
      name: "My Tasks",
      visibleOnBoard: true,
      createdAt: now,
      order: 0,
    },
    {
      id: errandsId,
      name: "Errands & Groceries",
      visibleOnBoard: true,
      createdAt: now,
      order: 1,
    },
  ];

  const tasks: TaskItem[] = [
    {
      id: "task_seed_1",
      listId: myTasksId,
      title: "Check me off for a stupid animation",
      details: "Click the circle on the left. Brace yourself.",
      starred: true,
      completed: false,
      createdAt: now,
      order: 0,
    },
    {
      id: "task_seed_2",
      listId: myTasksId,
      title: "Schedule meeting with giant stone head",
      details: "Bring sunglasses and dramatic cinema music",
      dueDate: today,
      starred: false,
      completed: false,
      createdAt: now,
      order: 1,
    },
    {
      id: "task_seed_3",
      listId: myTasksId,
      title: "Launch side project into orbit",
      starred: false,
      completed: false,
      createdAt: now,
      order: 2,
    },
    {
      id: "task_seed_4",
      listId: myTasksId,
      title: "Install TwoDue and question my priorities",
      starred: false,
      completed: true,
      completedAt: now,
      createdAt: now,
      order: 3,
    },
    {
      id: "task_seed_5",
      listId: errandsId,
      title: "Buy 200 emergency bananas",
      details: "Just in case of an explosion",
      starred: true,
      completed: false,
      createdAt: now,
      order: 0,
    },
    {
      id: "task_seed_6",
      listId: errandsId,
      title: "Pick up extra toilet paper",
      starred: false,
      completed: false,
      createdAt: now,
      order: 1,
    },
    {
      id: "task_seed_7",
      listId: errandsId,
      title: "Feed the parade ducks",
      starred: false,
      completed: false,
      createdAt: now,
      order: 2,
    },
  ];

  return {
    version: 1,
    lists,
    tasks,
    preferences: {
      soundEnabled: true,
      theme: "system",
    },
  };
}

function isValidState(value: unknown): value is TwoDueState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<TwoDueState>;
  return (
    candidate.version === 1 &&
    Array.isArray(candidate.lists) &&
    Array.isArray(candidate.tasks) &&
    !!candidate.preferences &&
    typeof candidate.preferences === "object"
  );
}

function emitStateChange(state: TwoDueState): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<TwoDueState>(STATE_CHANGE_EVENT, { detail: state }));
  }
}

export function saveState(state: TwoDueState): TwoDueState {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
  emitStateChange(state);
  return state;
}

export function loadState(): TwoDueState {
  if (typeof window === "undefined" || !window.localStorage) {
    return createSeedState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isValidState(parsed)) {
      const seed = createSeedState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }

    // Normalize preferences in case an older shape exists
    const soundEnabled =
      typeof parsed.preferences.soundEnabled === "boolean"
        ? parsed.preferences.soundEnabled
        : true;
    const theme =
      parsed.preferences.theme === "light" ||
      parsed.preferences.theme === "dark" ||
      parsed.preferences.theme === "system"
        ? parsed.preferences.theme
        : "system";

    return {
      version: 1,
      lists: parsed.lists,
      tasks: parsed.tasks,
      preferences: { soundEnabled, theme },
    };
  } catch {
    const seed = createSeedState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // Ignore storage quota/access errors
    }
    return seed;
  }
}

export function createList(name: string): { state: TwoDueState; list: TaskList } {
  const current = loadState();
  const trimmed = name.trim();
  const nextOrder =
    current.lists.length > 0 ? Math.max(...current.lists.map((l) => l.order)) + 1 : 0;

  const list: TaskList = {
    id: generateId("list"),
    name: trimmed || "New list",
    visibleOnBoard: true,
    createdAt: new Date().toISOString(),
    order: nextOrder,
  };

  const state: TwoDueState = {
    ...current,
    lists: [...current.lists, list],
  };

  return { state: saveState(state), list };
}

export function renameList(listId: string, name: string): TwoDueState {
  const current = loadState();
  const trimmed = name.trim();
  if (!trimmed) return current;

  const state: TwoDueState = {
    ...current,
    lists: current.lists.map((list) =>
      list.id === listId ? { ...list, name: trimmed } : list,
    ),
  };

  return saveState(state);
}

export function deleteList(listId: string): TwoDueState {
  const current = loadState();
  const state: TwoDueState = {
    ...current,
    lists: current.lists.filter((list) => list.id !== listId),
    tasks: current.tasks.filter((task) => task.listId !== listId),
  };

  return saveState(state);
}

export function toggleListVisibility(listId: string): TwoDueState {
  const current = loadState();
  const state: TwoDueState = {
    ...current,
    lists: current.lists.map((list) =>
      list.id === listId ? { ...list, visibleOnBoard: !list.visibleOnBoard } : list,
    ),
  };

  return saveState(state);
}

export interface CreateTaskInput {
  listId: string;
  title: string;
  details?: string;
  dueDate?: string;
  starred?: boolean;
}

export function createTask(input: CreateTaskInput): { state: TwoDueState; task: TaskItem } {
  const current = loadState();
  const listTasks = current.tasks.filter((t) => t.listId === input.listId);
  const minOrder = listTasks.length > 0 ? Math.min(...listTasks.map((t) => t.order)) : 0;

  const task: TaskItem = {
    id: generateId("task"),
    listId: input.listId,
    title: input.title.trim(),
    details: input.details?.trim() || undefined,
    dueDate: input.dueDate?.trim() || undefined,
    starred: Boolean(input.starred),
    completed: false,
    createdAt: new Date().toISOString(),
    // Insert at top of the list, matching Google Tasks
    order: minOrder - 1,
  };

  const state: TwoDueState = {
    ...current,
    tasks: [task, ...current.tasks],
  };

  return { state: saveState(state), task };
}

export interface UpdateTaskPatch {
  title?: string;
  details?: string | undefined;
  dueDate?: string | undefined;
  starred?: boolean;
}

export function updateTask(taskId: string, patch: UpdateTaskPatch): TwoDueState {
  const current = loadState();
  const state: TwoDueState = {
    ...current,
    tasks: current.tasks.map((task) => {
      if (task.id !== taskId) return task;
      const nextTitle =
        patch.title !== undefined ? patch.title.trim() || task.title : task.title;
      const nextDetails =
        "details" in patch ? patch.details?.trim() || undefined : task.details;
      const nextDueDate =
        "dueDate" in patch ? patch.dueDate?.trim() || undefined : task.dueDate;

      return {
        ...task,
        title: nextTitle,
        details: nextDetails,
        dueDate: nextDueDate,
        starred: patch.starred !== undefined ? patch.starred : task.starred,
      };
    }),
  };

  return saveState(state);
}

export function toggleTaskCompleted(taskId: string): {
  state: TwoDueState;
  task: TaskItem | undefined;
  becameCompleted: boolean;
} {
  const current = loadState();
  let updatedTask: TaskItem | undefined;
  let becameCompleted = false;

  const tasks = current.tasks.map((task) => {
    if (task.id !== taskId) return task;
    const nextCompleted = !task.completed;
    becameCompleted = !task.completed && nextCompleted;
    updatedTask = {
      ...task,
      completed: nextCompleted,
      completedAt: nextCompleted ? new Date().toISOString() : undefined,
    };
    return updatedTask;
  });

  if (!updatedTask) {
    return { state: current, task: undefined, becameCompleted: false };
  }

  return {
    state: saveState({ ...current, tasks }),
    task: updatedTask,
    becameCompleted,
  };
}

export function toggleTaskStarred(taskId: string): TwoDueState {
  const current = loadState();
  const state: TwoDueState = {
    ...current,
    tasks: current.tasks.map((task) =>
      task.id === taskId ? { ...task, starred: !task.starred } : task,
    ),
  };

  return saveState(state);
}

export function deleteTask(taskId: string): TwoDueState {
  const current = loadState();
  const state: TwoDueState = {
    ...current,
    tasks: current.tasks.filter((task) => task.id !== taskId),
  };

  return saveState(state);
}

export function clearCompletedInList(listId: string): TwoDueState {
  const current = loadState();
  const state: TwoDueState = {
    ...current,
    tasks: current.tasks.filter((task) => !(task.listId === listId && task.completed)),
  };

  return saveState(state);
}

export function updatePreferences(patch: Partial<TwoDuePreferences>): TwoDueState {
  const current = loadState();
  const state: TwoDueState = {
    ...current,
    preferences: {
      ...current.preferences,
      ...patch,
    },
  };

  return saveState(state);
}
