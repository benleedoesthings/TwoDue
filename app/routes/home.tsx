import { useOutletContext, useSearchParams } from "react-router";
import { Plus } from "lucide-react";
import { TaskListCard } from "~/components/tasks/task-list-card";
import { Button } from "~/components/ui/button";
import type { AppOutletContext } from "~/lib/outlet-context";
import {
  clearCompletedInList,
  createTask,
  deleteList,
  deleteTask,
  loadState,
  renameList,
  toggleTaskCompleted,
  toggleTaskStarred,
  updateTask,
} from "~/lib/storage";
import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "TwoDue — Seriously Stupid Tasks" },
    {
      name: "description",
      content: "A Google Tasks–style board where checking off tasks triggers absurd animations.",
    },
  ];
}

export async function clientLoader() {
  return loadState();
}

export default function HomePage({ loaderData }: Route.ComponentProps) {
  const outletContext = useOutletContext<AppOutletContext | undefined>();
  const [searchParams] = useSearchParams();
  const state = outletContext?.state ?? loaderData;
  const starredOnly = searchParams.get("filter") === "starred";

  const visibleLists = [...state.lists]
    .sort((a, b) => a.order - b.order)
    .filter((list) => list.visibleOnBoard);

  if (visibleLists.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <span className="text-5xl select-none">📝</span>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          No lists visible on your board
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Toggle a list back on from the sidebar, or create a brand new list to start
          checking things off.
        </p>
        <Button
          onClick={() => outletContext?.openCreateListDialog()}
          className="mt-5 rounded-full"
        >
          <Plus className="h-4 w-4" />
          Create new list
        </Button>
      </div>
    );
  }

  return (
    <div className="board-scroll flex h-full items-start gap-4 overflow-x-auto p-4 sm:p-5">
      {visibleLists.map((list) => {
        const listTasks = state.tasks.filter((task) => task.listId === list.id);
        const nonce =
          outletContext?.quickCreateRequest?.listId === list.id
            ? outletContext.quickCreateRequest.nonce
            : undefined;

        return (
          <TaskListCard
            key={list.id}
            list={list}
            tasks={listTasks}
            starredOnly={starredOnly}
            soundEnabled={state.preferences.soundEnabled}
            quickCreateNonce={nonce}
            onQuickCreateHandled={outletContext?.clearQuickCreateRequest}
            onCreateTask={(input) => createTask(input)}
            onUpdateTask={(taskId, patch) => updateTask(taskId, patch)}
            onToggleTaskCompleted={(taskId) => {
              const result = toggleTaskCompleted(taskId);
              return {
                becameCompleted: result.becameCompleted,
                taskTitle: result.task?.title ?? "",
              };
            }}
            onToggleTaskStarred={(taskId) => toggleTaskStarred(taskId)}
            onDeleteTask={(taskId) => deleteTask(taskId)}
            onClearCompleted={(listId) => clearCompletedInList(listId)}
            onRenameList={(listId, name) => renameList(listId, name)}
            onDeleteList={(listId) => deleteList(listId)}
          />
        );
      })}

      {/* Add new list column card */}
      <button
        type="button"
        onClick={() => outletContext?.openCreateListDialog()}
        className="flex h-14 w-[280px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/45 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-card hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Plus className="h-4 w-4" />
        New list
      </button>
    </div>
  );
}
