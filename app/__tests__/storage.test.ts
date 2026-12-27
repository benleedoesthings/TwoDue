import { beforeEach, describe, expect, it } from "vitest";
import {
  STORAGE_KEY,
  clearCompletedInList,
  createList,
  createTask,
  deleteList,
  deleteTask,
  loadState,
  moveTask,
  renameList,
  reorderLists,
  reorderTasksInList,
  toggleListVisibility,
  toggleTaskCompleted,
  toggleTaskStarred,
  updatePreferences,
  updateTask,
} from "~/lib/storage";

describe("storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("seeds default Google Tasks–style lists and tasks when empty", () => {
    const state = loadState();
    expect(state.version).toBe(1);
    expect(state.lists.length).toBeGreaterThanOrEqual(2);
    expect(state.tasks.length).toBeGreaterThanOrEqual(4);
    expect(state.preferences.soundEnabled).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it("recovers gracefully from malformed JSON in localStorage", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not valid json!!!");
    const state = loadState();
    expect(state.version).toBe(1);
    expect(state.lists.length).toBeGreaterThanOrEqual(2);
  });

  it("supports creating, renaming, toggling visibility, and deleting lists", () => {
    const { list } = createList("  Work Stuff  ");
    expect(list.name).toBe("Work Stuff");
    expect(list.visibleOnBoard).toBe(true);

    renameList(list.id, "Deep Work");
    expect(loadState().lists.find((l) => l.id === list.id)?.name).toBe("Deep Work");

    toggleListVisibility(list.id);
    expect(loadState().lists.find((l) => l.id === list.id)?.visibleOnBoard).toBe(false);

    createTask({ listId: list.id, title: "Write tests" });
    deleteList(list.id);
    const after = loadState();
    expect(after.lists.find((l) => l.id === list.id)).toBeUndefined();
    expect(after.tasks.filter((t) => t.listId === list.id)).toHaveLength(0);
  });

  it("inserts new tasks at top, updates fields, stars, and deletes", () => {
    const listId = loadState().lists[0].id;
    const { task: first } = createTask({ listId, title: "First added" });
    const { task: second } = createTask({
      listId,
      title: "Second added",
      details: "Top of list",
    });

    expect(second.order).toBeLessThan(first.order);

    updateTask(second.id, { title: "Edited second", details: "Updated details" });
    toggleTaskStarred(second.id);

    const updated = loadState().tasks.find((t) => t.id === second.id);
    expect(updated?.title).toBe("Edited second");
    expect(updated?.details).toBe("Updated details");
    expect(updated?.starred).toBe(true);

    deleteTask(second.id);
    expect(loadState().tasks.find((t) => t.id === second.id)).toBeUndefined();
  });

  it("tracks becameCompleted accurately on check and uncheck and clears completed", () => {
    const listId = loadState().lists[0].id;
    const { task } = createTask({ listId, title: "Complete me" });

    const checked = toggleTaskCompleted(task.id);
    expect(checked.becameCompleted).toBe(true);
    expect(checked.task?.completed).toBe(true);

    const unchecked = toggleTaskCompleted(task.id);
    expect(unchecked.becameCompleted).toBe(false);
    expect(unchecked.task?.completed).toBe(false);

    toggleTaskCompleted(task.id);
    clearCompletedInList(listId);
    expect(loadState().tasks.filter((t) => t.listId === listId && t.completed)).toHaveLength(0);
  });

  it("persists sound and theme preferences", () => {
    updatePreferences({ soundEnabled: false, theme: "dark" });
    const { preferences } = loadState();
    expect(preferences.soundEnabled).toBe(false);
    expect(preferences.theme).toBe("dark");
  });

  it("reorders visible lists while preserving hidden lists in their slots", () => {
    const { list: third } = createList("Third");
    const { list: hidden } = createList("Hidden");
    toggleListVisibility(hidden.id);
    const { list: fourth } = createList("Fourth");

    const before = [...loadState().lists].sort((a, b) => a.order - b.order);
    const firstId = before[0].id;
    const secondId = before[1].id;

    // Reverse visible lists: [fourth, third, second, first] while hidden stays at index 3
    reorderLists([fourth.id, third.id, secondId, firstId]);

    const after = [...loadState().lists].sort((a, b) => a.order - b.order);
    expect(after.map((l) => l.id)).toEqual([
      fourth.id,
      third.id,
      secondId,
      hidden.id,
      firstId,
    ]);
    expect(after.map((l) => l.order)).toEqual([0, 1, 2, 3, 4]);
  });

  it("reorders active tasks inside a list while preserving completed and filtered-out tasks", () => {
    const listId = createList("Sortable Tasks").list.id;
    const t1 = createTask({ listId, title: "T1", starred: true }).task;
    const t2 = createTask({ listId, title: "T2", starred: false }).task;
    const t3 = createTask({ listId, title: "T3", starred: true }).task;
    const done = createTask({ listId, title: "Done" }).task;
    toggleTaskCompleted(done.id);

    // Creation inserts at top so sorted order is [done, t3, t2, t1]
    // Reorder only starred active tasks [t1, t3] -> slots of t3 and t1 swap while done & t2 stay put
    reorderTasksInList(listId, [t1.id, t3.id]);

    const after = loadState()
      .tasks.filter((t) => t.listId === listId)
      .sort((a, b) => a.order - b.order);

    expect(after.map((t) => t.id)).toEqual([done.id, t1.id, t2.id, t3.id]);
    expect(after.map((t) => t.order)).toEqual([0, 1, 2, 3]);
  });

  it("moves an active task across lists at a specific index and normalizes both lists", () => {
    const listA = createList("List A").list.id;
    const listB = createList("List B").list.id;
    const a1 = createTask({ listId: listA, title: "A1" }).task;
    const a2 = createTask({ listId: listA, title: "A2" }).task;
    const b1 = createTask({ listId: listB, title: "B1" }).task;
    const b2 = createTask({ listId: listB, title: "B2" }).task;

    // Move a2 between b2 (top) and b1 (bottom) in List B
    moveTask(a2.id, listB, [b2.id, a2.id, b1.id]);

    const state = loadState();
    const tasksA = state.tasks
      .filter((t) => t.listId === listA)
      .sort((a, b) => a.order - b.order);
    const tasksB = state.tasks
      .filter((t) => t.listId === listB)
      .sort((a, b) => a.order - b.order);

    expect(tasksA.map((t) => t.id)).toEqual([a1.id]);
    expect(tasksA.map((t) => t.order)).toEqual([0]);
    expect(tasksB.map((t) => t.id)).toEqual([b2.id, a2.id, b1.id]);
    expect(tasksB.map((t) => t.order)).toEqual([0, 1, 2]);
  });

  it("persists dueTime and recurrence, and clears them if dueDate is cleared", () => {
    const listId = createList("Scheduled").list.id;
    const { task } = createTask({
      listId,
      title: "Morning standup",
      dueDate: "2026-12-25",
      dueTime: "09:30",
      recurrence: {
        interval: 1,
        frequency: "week",
        weekdays: [1, 3, 5],
        end: { kind: "never" },
        completedCount: 0,
      },
    });

    expect(task.dueDate).toBe("2026-12-25");
    expect(task.dueTime).toBe("09:30");
    expect(task.recurrence?.frequency).toBe("week");
    expect(task.recurrence?.weekdays).toEqual([1, 3, 5]);

    updateTask(task.id, { dueDate: undefined });
    const cleared = loadState().tasks.find((t) => t.id === task.id);
    expect(cleared?.dueDate).toBeUndefined();
    expect(cleared?.dueTime).toBeUndefined();
    expect(cleared?.recurrence).toBeUndefined();
  });

  it("completes a recurring task into Completed and spawns the next occurrence in place advancing from scheduled dueDate", () => {
    const listId = createList("Habits").list.id;
    const bottom = createTask({ listId, title: "Bottom" }).task;
    const recurring = createTask({
      listId,
      title: "Take vitamins",
      details: "With water",
      dueDate: "2026-12-20", // Overdue — should still advance from scheduled date (Dec 20 -> Dec 21)
      dueTime: "08:00",
      starred: true,
      recurrence: {
        interval: 1,
        frequency: "day",
        end: { kind: "afterCount", count: 2 },
        completedCount: 0,
      },
    }).task;
    const top = createTask({ listId, title: "Top" }).task;

    // 1st completion: logs completed occurrence + spawns 2nd occurrence at same order
    const firstComplete = toggleTaskCompleted(recurring.id);
    expect(firstComplete.becameCompleted).toBe(true);
    expect(firstComplete.task?.completed).toBe(true);
    expect(firstComplete.spawnedTask).toBeDefined();
    expect(firstComplete.spawnedTask?.dueDate).toBe("2026-12-21");
    expect(firstComplete.spawnedTask?.dueTime).toBe("08:00");
    expect(firstComplete.spawnedTask?.starred).toBe(true);
    expect(firstComplete.spawnedTask?.order).toBe(recurring.order);
    expect(firstComplete.spawnedTask?.recurrence?.completedCount).toBe(1);

    const activeOrder = loadState()
      .tasks.filter((t) => t.listId === listId && !t.completed)
      .sort((a, b) => a.order - b.order)
      .map((t) => t.title);
    expect(activeOrder).toEqual([top.title, "Take vitamins", bottom.title]);

    // 2nd completion hits afterCount = 2 -> no 3rd occurrence spawned
    const secondComplete = toggleTaskCompleted(firstComplete.spawnedTask!.id);
    expect(secondComplete.becameCompleted).toBe(true);
    expect(secondComplete.spawnedTask).toBeUndefined();

    const remainingActive = loadState().tasks.filter(
      (t) => t.listId === listId && !t.completed && t.title === "Take vitamins",
    );
    const completedCopies = loadState().tasks.filter(
      (t) => t.listId === listId && t.completed && t.title === "Take vitamins",
    );
    expect(remainingActive).toHaveLength(0);
    expect(completedCopies).toHaveLength(2);
  });

  it("unchecking a completed recurring task removes its untouched spawned successor without duplicating the series", () => {
    const listId = createList("Undo Test").list.id;
    const { task } = createTask({
      listId,
      title: "Water plants",
      dueDate: "2026-12-25",
      recurrence: {
        interval: 3,
        frequency: "day",
        end: { kind: "never" },
        completedCount: 0,
      },
    });

    const completed = toggleTaskCompleted(task.id);
    expect(completed.spawnedTask?.dueDate).toBe("2026-12-28");

    // Immediately uncheck the completed occurrence
    const undone = toggleTaskCompleted(task.id);
    expect(undone.becameCompleted).toBe(false);
    expect(undone.task?.completed).toBe(false);
    expect(undone.task?.dueDate).toBe("2026-12-25");
    expect(undone.task?.recurrence?.completedCount).toBe(0);

    const allInList = loadState().tasks.filter((t) => t.listId === listId);
    expect(allInList).toHaveLength(1);
    expect(allInList[0].id).toBe(task.id);
  });

  it("preserves an edited spawned successor on uncheck and restores the old item as non-recurring", () => {
    const listId = createList("Preserve Edits").list.id;
    const { task } = createTask({
      listId,
      title: "Pay rent",
      dueDate: "2026-12-25",
      recurrence: {
        interval: 1,
        frequency: "month",
        monthly: { kind: "dayOfMonth", day: 25 },
        end: { kind: "never" },
        completedCount: 0,
      },
    });

    const completed = toggleTaskCompleted(task.id);
    const successor = completed.spawnedTask!;
    updateTask(successor.id, { title: "Pay rent (new amount)", details: "$2100" });

    // Unchecking the old completed occurrence must NOT delete the edited successor
    const undone = toggleTaskCompleted(task.id);
    expect(undone.task?.completed).toBe(false);
    expect(undone.task?.recurrence).toBeUndefined();

    const tasks = loadState().tasks.filter((t) => t.listId === listId);
    expect(tasks).toHaveLength(2);
    const keptSuccessor = tasks.find((t) => t.id === successor.id);
    expect(keptSuccessor?.title).toBe("Pay rent (new amount)");
    expect(keptSuccessor?.details).toBe("$2100");
    expect(keptSuccessor?.recurrence?.frequency).toBe("month");
  });
});

