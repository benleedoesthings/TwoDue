import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DragDropProvider } from "@dnd-kit/react";
import { TaskListCard } from "~/components/tasks/task-list-card";
import { TooltipProvider } from "~/components/ui/tooltip";
import * as animationBus from "~/lib/animation-bus";
import { computeNextOccurrenceDate } from "~/lib/recurrence";
import type { TaskItem, TaskList } from "~/types/todo";

const baseList: TaskList = {
  id: "list_1",
  name: "My Tasks",
  visibleOnBoard: true,
  createdAt: new Date().toISOString(),
  order: 0,
};

function Harness({
  initialTasks,
  collapsedForListDrag = false,
}: {
  initialTasks: TaskItem[];
  collapsedForListDrag?: boolean;
}) {
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);

  return (
    <TooltipProvider>
      <DragDropProvider>
        <TaskListCard
          list={baseList}
          tasks={tasks}
          starredOnly={false}
          soundEnabled={false}
          collapsedForListDrag={collapsedForListDrag}
          onCreateTask={(input) => {
            setTasks((prev) => [
              {
                id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                listId: input.listId,
                title: input.title,
                details: input.details,
                dueDate: input.dueDate,
                dueTime: input.dueTime,
                recurrence: input.recurrence,
                starred: Boolean(input.starred),
                completed: false,
                createdAt: new Date().toISOString(),
                order: prev.length > 0 ? Math.min(...prev.map((t) => t.order)) - 1 : 0,
              },
              ...prev,
            ]);
          }}
          onUpdateTask={(taskId, patch) => {
            setTasks((prev) =>
              prev.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
            );
          }}
          onToggleTaskCompleted={(taskId) => {
            let becameCompleted = false;
            let taskTitle = "";
            setTasks((prev) => {
              const target = prev.find((t) => t.id === taskId);
              if (!target) return prev;
              becameCompleted = !target.completed;
              taskTitle = target.title;
              if (!target.completed && target.recurrence && target.dueDate) {
                const nextDue = computeNextOccurrenceDate(target.dueDate, target.recurrence);
                const nextList = prev.map((t) =>
                  t.id === taskId ? { ...t, completed: true } : t,
                );
                if (nextDue) {
                  nextList.push({
                    ...target,
                    id: `task_spawned_${Date.now()}`,
                    dueDate: nextDue,
                    completed: false,
                    recurrence: {
                      ...target.recurrence,
                      completedCount: target.recurrence.completedCount + 1,
                    },
                  });
                }
                return nextList;
              }
              return prev.map((t) =>
                t.id === taskId ? { ...t, completed: !t.completed } : t,
              );
            });
            return { becameCompleted, taskTitle };
          }}
          onToggleTaskStarred={(taskId) => {
            setTasks((prev) =>
              prev.map((t) => (t.id === taskId ? { ...t, starred: !t.starred } : t)),
            );
          }}
          onDeleteTask={(taskId) => {
            setTasks((prev) => prev.filter((t) => t.id !== taskId));
          }}
          onClearCompleted={() => {
            setTasks((prev) => prev.filter((t) => !t.completed));
          }}
          onRenameList={() => {}}
          onDeleteList={() => {}}
        />
      </DragDropProvider>
    </TooltipProvider>
  );
}

describe("TaskListCard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("opens unified quick-entry row from 'Add a task' and adds item below", async () => {
    const user = userEvent.setup();
    render(<Harness initialTasks={[]} />);

    await user.click(screen.getByRole("button", { name: /add (a )?task/i }));
    expect(screen.getByTestId("task-quick-entry-create")).toBeInTheDocument();

    const titleInput = screen.getByLabelText("Task title");
    await user.type(titleInput, "Buy emergency ducks{Enter}");

    expect(await screen.findByText("Buy emergency ducks")).toBeInTheDocument();
  });

  it("opens the same quick-entry row when clicking an existing task to edit it", async () => {
    const user = userEvent.setup();
    const task: TaskItem = {
      id: "task_existing",
      listId: "list_1",
      title: "Original task",
      details: "Original note",
      starred: false,
      completed: false,
      createdAt: new Date().toISOString(),
      order: 0,
    };

    render(<Harness initialTasks={[task]} />);

    await user.click(screen.getByText("Original task"));
    expect(screen.getByTestId("task-quick-entry-edit")).toBeInTheDocument();

    const titleInput = screen.getByLabelText("Task title");
    await user.clear(titleInput);
    await user.type(titleInput, "Renamed inline{Enter}");

    await waitFor(() => {
      expect(screen.queryByTestId("task-quick-entry-edit")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Renamed inline")).toBeInTheDocument();
  });

  it("fires stupid animation only when checking off, not when unchecking", async () => {
    const user = userEvent.setup();
    const triggerSpy = vi.spyOn(animationBus, "triggerStupidAnimation");

    const task: TaskItem = {
      id: "task_check",
      listId: "list_1",
      title: "Launch rocket",
      starred: false,
      completed: false,
      createdAt: new Date().toISOString(),
      order: 0,
    };

    render(<Harness initialTasks={[task]} />);

    await user.click(screen.getByRole("button", { name: /mark "launch rocket" as completed/i }));
    expect(triggerSpy).toHaveBeenCalledTimes(1);
    expect(triggerSpy.mock.calls[0][0].taskTitle).toBe("Launch rocket");

    const completedToggle = await screen.findByRole("button", { name: /completed \(1\)/i });
    await user.click(completedToggle);

    const incompleteButton = await screen.findByRole("button", {
      name: /mark "launch rocket" as incomplete/i,
    });
    await user.click(incompleteButton);

    expect(triggerSpy).toHaveBeenCalledTimes(1);
  });

  it("makes non-editing active rows whole-row draggable and shows a left drag handle while editing", async () => {
    const user = userEvent.setup();
    const activeTask: TaskItem = {
      id: "task_active",
      listId: "list_1",
      title: "Draggable task",
      starred: false,
      completed: false,
      createdAt: new Date().toISOString(),
      order: 0,
    };
    const completedTask: TaskItem = {
      id: "task_done",
      listId: "list_1",
      title: "Finished task",
      starred: false,
      completed: true,
      createdAt: new Date().toISOString(),
      order: 1,
    };

    render(<Harness initialTasks={[activeTask, completedTask]} />);

    // In normal mode, the entire row is draggable (no separate drag handle button blocking the row)
    expect(screen.queryByRole("button", { name: 'Drag "Draggable task"' })).not.toBeInTheDocument();

    // Clicking the task title opens inline edit mode with a dedicated left drag handle button
    await user.click(screen.getByText("Draggable task"));
    expect(screen.getByTestId("task-quick-entry-edit")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: 'Drag "Draggable task"' })).toBeInTheDocument();

    // Close edit mode and expand completed section -> completed task has no drag handle
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /completed \(1\)/i }));
    expect(screen.queryByRole("button", { name: 'Drag "Finished task"' })).not.toBeInTheDocument();
  });

  it("collapses card body and shows compact active task count when collapsedForListDrag is true", () => {
    const activeTasks: TaskItem[] = [
      {
        id: "task_1",
        listId: "list_1",
        title: "First active",
        starred: false,
        completed: false,
        createdAt: new Date().toISOString(),
        order: 0,
      },
      {
        id: "task_2",
        listId: "list_1",
        title: "Second active",
        starred: false,
        completed: false,
        createdAt: new Date().toISOString(),
        order: 1,
      },
      {
        id: "task_3",
        listId: "list_1",
        title: "Already done",
        starred: false,
        completed: true,
        createdAt: new Date().toISOString(),
        order: 2,
      },
    ];

    render(<Harness initialTasks={activeTasks} collapsedForListDrag />);

    const countBadge = screen.getByTestId("collapsed-task-count");
    expect(countBadge).toHaveTextContent("2");
    expect(countBadge).not.toHaveClass("sm:hidden");

    const addTaskButtonWrapper = screen.getByRole("button", { name: /add (a )?task/i }).parentElement;
    expect(addTaskButtonWrapper).toHaveClass("hidden");

    const taskBodyWrapper = screen.getByTestId("task-list-body");
    expect(taskBodyWrapper).toHaveClass("hidden");
  });

  it("opens the Date & Repeat dialog without closing quick-entry and saves date, time, and recurrence", async () => {
    const user = userEvent.setup();
    render(<Harness initialTasks={[]} />);

    await user.click(screen.getByRole("button", { name: /add (a )?task/i }));
    const titleInput = screen.getByLabelText("Task title");
    await user.type(titleInput, "Stretch break");

    // Open Date & Repeat dialog
    await user.click(screen.getByRole("button", { name: /pick due date/i }));
    expect(await screen.findByTestId("task-schedule-dialog")).toBeInTheDocument();
    // Quick-entry row must remain open underneath the portaled dialog
    expect(screen.getByTestId("task-quick-entry-create")).toBeInTheDocument();

    // Set a custom time
    const timeInput = screen.getByLabelText("Due time");
    await user.type(timeInput, "9:15 AM");

    // Enable repeat and configure "After 5 occurrences"
    await user.click(screen.getByRole("button", { name: /does not repeat/i }));
    expect(screen.getByTestId("recurrence-settings")).toBeInTheDocument();

    const intervalInput = screen.getByLabelText("Repeat interval");
    await user.clear(intervalInput);
    await user.type(intervalInput, "2");

    const countInput = screen.getByLabelText("Number of occurrences");
    await user.clear(countInput);
    await user.type(countInput, "5");

    // Confirm schedule dialog
    await user.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => {
      expect(screen.queryByTestId("task-schedule-dialog")).not.toBeInTheDocument();
    });

    // Quick-entry row is still open with formatted due date + time chip and repeat icon
    expect(screen.getByTestId("task-quick-entry-create")).toBeInTheDocument();
    expect(screen.getByText(/9:15 AM/)).toBeInTheDocument();

    // Submit task with Enter
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Stretch break")).toBeInTheDocument();
    expect(screen.getByLabelText(/Every 2 days, 5 times/i)).toBeInTheDocument();
  });

  it("completing a recurring task fires animation, logs to Completed (1), and spawns next occurrence", async () => {
    const user = userEvent.setup();
    const triggerSpy = vi.spyOn(animationBus, "triggerStupidAnimation");

    const recurringTask: TaskItem = {
      id: "task_recur_1",
      listId: "list_1",
      title: "Feed ducks",
      dueDate: "2026-12-25",
      dueTime: "09:00",
      recurrence: {
        interval: 1,
        frequency: "day",
        end: { kind: "never" },
        completedCount: 0,
      },
      starred: false,
      completed: false,
      createdAt: new Date().toISOString(),
      order: 0,
    };

    render(<Harness initialTasks={[recurringTask]} />);

    await user.click(screen.getByRole("button", { name: /mark "feed ducks" as completed/i }));
    expect(triggerSpy).toHaveBeenCalledTimes(1);

    // Completed (1) appears AND the next occurrence ("Feed ducks") stays active with next day's date
    expect(await screen.findByRole("button", { name: /completed \(1\)/i })).toBeInTheDocument();
    expect(screen.getByText("Feed ducks")).toBeInTheDocument();
    expect(screen.getByText(/9:00 AM/)).toBeInTheDocument();
  });
});

