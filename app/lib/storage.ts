import {
  areRecurrencesEqual,
  computeNextOccurrenceDate,
  isValidDueTime,
  sanitizeRecurrence,
} from "~/lib/recurrence";
import type {
  TaskItem,
  TaskList,
  TaskRecurrence,
  TwoDuePreferences,
  TwoDueState,
} from "~/types/todo";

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
  dueTime?: string;
  recurrence?: TaskRecurrence;
  starred?: boolean;
}

export function createTask(input: CreateTaskInput): { state: TwoDueState; task: TaskItem } {
  const current = loadState();
  const listTasks = current.tasks.filter((t) => t.listId === input.listId);
  const minOrder = listTasks.length > 0 ? Math.min(...listTasks.map((t) => t.order)) : 0;

  const dueDate = input.dueDate?.trim() || undefined;
  const rawDueTime = input.dueTime?.trim() || undefined;
  const dueTime = dueDate && rawDueTime && isValidDueTime(rawDueTime) ? rawDueTime : undefined;
  const recurrence =
    dueDate && input.recurrence ? sanitizeRecurrence(input.recurrence, dueDate) : undefined;

  const task: TaskItem = {
    id: generateId("task"),
    listId: input.listId,
    title: input.title.trim(),
    details: input.details?.trim() || undefined,
    dueDate,
    dueTime,
    recurrence,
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
  dueTime?: string | undefined;
  recurrence?: TaskRecurrence | undefined;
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
      const rawDueTime =
        "dueTime" in patch ? patch.dueTime?.trim() || undefined : task.dueTime;
      const nextDueTime =
        nextDueDate && rawDueTime && isValidDueTime(rawDueTime) ? rawDueTime : undefined;
      const rawRecurrence =
        "recurrence" in patch ? patch.recurrence : task.recurrence;
      const nextRecurrence =
        nextDueDate && rawRecurrence
          ? sanitizeRecurrence(rawRecurrence, nextDueDate)
          : undefined;

      return {
        ...task,
        title: nextTitle,
        details: nextDetails,
        dueDate: nextDueDate,
        dueTime: nextDueTime,
        recurrence: nextRecurrence,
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
  spawnedTask?: TaskItem;
} {
  const current = loadState();
  const target = current.tasks.find((t) => t.id === taskId);
  if (!target) {
    return { state: current, task: undefined, becameCompleted: false };
  }

  const nowIso = new Date().toISOString();

  // Case 1: Incomplete -> Complete
  if (!target.completed) {
    let spawnedTask: TaskItem | undefined;

    if (target.recurrence && target.dueDate) {
      const sanitizedRule = sanitizeRecurrence(target.recurrence, target.dueDate);
      const nextDueDate = computeNextOccurrenceDate(target.dueDate, sanitizedRule);
      if (nextDueDate) {
        spawnedTask = {
          id: generateId("task"),
          listId: target.listId,
          title: target.title,
          details: target.details,
          dueDate: nextDueDate,
          dueTime: target.dueTime,
          recurrence: {
            ...sanitizedRule,
            completedCount: sanitizedRule.completedCount + 1,
          },
          starred: target.starred,
          completed: false,
          createdAt: nowIso,
          order: target.order,
        };
      }
    }

    const completedTask: TaskItem = {
      ...target,
      completed: true,
      completedAt: nowIso,
      spawnedNextTaskId: spawnedTask?.id,
    };

    const tasks = current.tasks.map((task) =>
      task.id === taskId ? completedTask : task,
    );
    if (spawnedTask) {
      tasks.push(spawnedTask);
    }

    return {
      state: saveState({ ...current, tasks }),
      task: completedTask,
      becameCompleted: true,
      spawnedTask,
    };
  }

  // Case 2: Complete -> Incomplete
  const activeSuccessor = target.spawnedNextTaskId
    ? current.tasks.find(
        (t) => t.id === target.spawnedNextTaskId && !t.completed,
      )
    : undefined;

  let isUntouchedSuccessor = false;
  if (activeSuccessor && target.recurrence && target.dueDate) {
    const sanitizedRule = sanitizeRecurrence(target.recurrence, target.dueDate);
    const expectedNextDueDate = computeNextOccurrenceDate(target.dueDate, sanitizedRule);
    const expectedNextRecurrence = {
      ...sanitizedRule,
      completedCount: sanitizedRule.completedCount + 1,
    };
    isUntouchedSuccessor =
      activeSuccessor.listId === target.listId &&
      activeSuccessor.title === target.title &&
      activeSuccessor.details === target.details &&
      activeSuccessor.dueDate === (expectedNextDueDate ?? undefined) &&
      activeSuccessor.dueTime === target.dueTime &&
      activeSuccessor.starred === target.starred &&
      areRecurrencesEqual(activeSuccessor.recurrence, expectedNextRecurrence);
  }

  const hadSpawnedSuccessor = Boolean(target.spawnedNextTaskId);
  const restoredTask: TaskItem = {
    ...target,
    completed: false,
    completedAt: undefined,
    spawnedNextTaskId: undefined,
    // If the spawned successor was edited, completed, or deleted, keep it and drop recurrence so we don't fork a duplicate series
    recurrence:
      hadSpawnedSuccessor && !isUntouchedSuccessor ? undefined : target.recurrence,
  };

  const tasks = current.tasks
    .filter((task) => !(isUntouchedSuccessor && activeSuccessor && task.id === activeSuccessor.id))
    .map((task) => (task.id === taskId ? restoredTask : task));

  return {
    state: saveState({ ...current, tasks }),
    task: restoredTask,
    becameCompleted: false,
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

export function reorderLists(orderedVisibleListIds: string[]): TwoDueState {
  const current = loadState();
  const sorted = [...current.lists].sort((a, b) => a.order - b.order);
  const visibleLists = sorted.filter((l) => l.visibleOnBoard);
  const visibleMap = new Map(visibleLists.map((l) => [l.id, l]));

  const orderedQueue: TaskList[] = [];
  const usedIds = new Set<string>();
  for (const id of orderedVisibleListIds) {
    const found = visibleMap.get(id);
    if (found && !usedIds.has(id)) {
      orderedQueue.push(found);
      usedIds.add(id);
    }
  }
  // Defensive guard: never drop a visible list omitted from orderedVisibleListIds
  for (const list of visibleLists) {
    if (!usedIds.has(list.id)) {
      orderedQueue.push(list);
    }
  }

  let visibleCursor = 0;
  const reordered = sorted.map((list) => {
    if (!list.visibleOnBoard) return list;
    return orderedQueue[visibleCursor++] ?? list;
  });

  const normalized = reordered.map((list, index) => ({ ...list, order: index }));
  return saveState({ ...current, lists: normalized });
}

function reorderListTasksSlice(
  allListTasks: TaskItem[],
  orderedActiveTaskIds: string[],
): TaskItem[] {
  const sorted = [...allListTasks].sort((a, b) => a.order - b.order);
  const idSet = new Set(orderedActiveTaskIds);
  const taskMap = new Map(sorted.map((t) => [t.id, t]));

  const orderedQueue: TaskItem[] = [];
  const queuedIds = new Set<string>();
  for (const id of orderedActiveTaskIds) {
    const task = taskMap.get(id);
    if (task && !queuedIds.has(id)) {
      orderedQueue.push(task);
      queuedIds.add(id);
    }
  }

  let cursor = 0;
  const reordered = sorted.map((task) => {
    if (!idSet.has(task.id)) return task;
    return orderedQueue[cursor++] ?? task;
  });

  return reordered.map((task, index) => ({ ...task, order: index }));
}

export function reorderTasksInList(
  listId: string,
  orderedActiveTaskIds: string[],
): TwoDueState {
  const current = loadState();
  const listTasks = current.tasks.filter((t) => t.listId === listId);
  if (listTasks.length === 0) return current;

  const updatedById = new Map(
    reorderListTasksSlice(listTasks, orderedActiveTaskIds).map((t) => [t.id, t]),
  );

  const tasks = current.tasks.map((task) => updatedById.get(task.id) ?? task);
  return saveState({ ...current, tasks });
}

export function moveTask(
  taskId: string,
  targetListId: string,
  orderedTargetActiveTaskIds: string[],
): TwoDueState {
  const current = loadState();
  const movingTask = current.tasks.find((t) => t.id === taskId);
  if (!movingTask || movingTask.completed) return current;

  if (movingTask.listId === targetListId) {
    return reorderTasksInList(targetListId, orderedTargetActiveTaskIds);
  }

  const targetListExists = current.lists.some((l) => l.id === targetListId);
  if (!targetListExists) return current;

  const sourceListId = movingTask.listId;
  const movedTask: TaskItem = { ...movingTask, listId: targetListId };

  // Normalize source list remaining tasks
  const sourceRemaining = current.tasks
    .filter((t) => t.listId === sourceListId && t.id !== taskId)
    .sort((a, b) => a.order - b.order)
    .map((t, index) => ({ ...t, order: index }));

  // Build target list with movedTask inserted cleanly at its requested position
  const existingTargetSorted = current.tasks
    .filter((t) => t.listId === targetListId)
    .sort((a, b) => a.order - b.order);

  const requestedIds = orderedTargetActiveTaskIds.includes(taskId)
    ? orderedTargetActiveTaskIds
    : [...orderedTargetActiveTaskIds, taskId];

  // Put movedTask into active slot sequence (before any completed tasks)
  const targetWithMoved = [...existingTargetSorted];
  const firstCompletedIndex = targetWithMoved.findIndex((t) => t.completed);
  if (firstCompletedIndex === -1) {
    targetWithMoved.push(movedTask);
  } else {
    targetWithMoved.splice(firstCompletedIndex, 0, movedTask);
  }

  // Ensure movedTask is positioned accurately relative to requestedIds
  const activeTargetSlice = targetWithMoved.filter((t) => !t.completed);
  const completedTargetSlice = targetWithMoved.filter((t) => t.completed);
  const orderedTargetActive = reorderListTasksSlice(activeTargetSlice, requestedIds);
  const normalizedTarget = [...orderedTargetActive, ...completedTargetSlice].map(
    (t, index) => ({ ...t, order: index }),
  );

  const updatedById = new Map<string, TaskItem>();
  for (const t of sourceRemaining) updatedById.set(t.id, t);
  for (const t of normalizedTarget) updatedById.set(t.id, t);

  const tasks = current.tasks.map((task) => updatedById.get(task.id) ?? task);
  return saveState({ ...current, tasks });
}
