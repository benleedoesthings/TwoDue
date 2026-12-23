import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TaskListCard } from "~/components/tasks/task-list-card";
import { TooltipProvider } from "~/components/ui/tooltip";
import * as animationBus from "~/lib/animation-bus";
import type { TaskItem, TaskList } from "~/types/todo";

const baseList: TaskList = {
  id: "list_1",
  name: "My Tasks",
  visibleOnBoard: true,
  createdAt: new Date().toISOString(),
  order: 0,
};

function Harness({ initialTasks }: { initialTasks: TaskItem[] }) {
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);

  return (
    <TooltipProvider>
      <TaskListCard
        list={baseList}
        tasks={tasks}
        starredOnly={false}
        soundEnabled={false}
        onCreateTask={(input) => {
          setTasks((prev) => [
            {
              id: `task_${Date.now()}`,
              listId: input.listId,
              title: input.title,
              details: input.details,
              dueDate: input.dueDate,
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
          setTasks((prev) =>
            prev.map((t) => {
              if (t.id !== taskId) return t;
              becameCompleted = !t.completed;
              taskTitle = t.title;
              return { ...t, completed: !t.completed };
            }),
          );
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

    await user.click(screen.getByRole("button", { name: /add a task/i }));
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
});
