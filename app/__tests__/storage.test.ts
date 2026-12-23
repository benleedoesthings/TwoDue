import { beforeEach, describe, expect, it } from "vitest";
import {
  STORAGE_KEY,
  clearCompletedInList,
  createList,
  createTask,
  deleteList,
  deleteTask,
  loadState,
  renameList,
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
});
