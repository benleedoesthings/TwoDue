import { useMemo, useRef, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";
import { DragDropProvider, DragOverlay } from "@dnd-kit/react";
import { move } from "@dnd-kit/helpers";
import { Plus } from "lucide-react";
import { SortableTaskListCard } from "~/components/tasks/sortable-task-list-card";
import { TaskListCard } from "~/components/tasks/task-list-card";
import { TaskRow } from "~/components/tasks/task-row";
import { Button } from "~/components/ui/button";
import { useNow } from "~/hooks/use-now";
import type { AppOutletContext } from "~/lib/outlet-context";
import {
  clearCompletedInList,
  createTask,
  deleteList,
  deleteTask,
  loadState,
  moveTask,
  renameList,
  reorderLists,
  reorderTasksInList,
  toggleTaskCompleted,
  toggleTaskStarred,
  updateTask,
} from "~/lib/storage";
import type { TaskItem, TaskList } from "~/types/todo";
import type { Route } from "./+types/home";

type ActiveDrag =
  | { kind: "task"; task: TaskItem; originListId: string }
  | { kind: "list"; list: TaskList };

function buildActiveColumns(
  lists: TaskList[],
  tasks: TaskItem[],
  starredOnly: boolean,
): Record<string, string[]> {
  const columns: Record<string, string[]> = {};
  for (const list of lists) {
    columns[list.id] = tasks
      .filter((t) => t.listId === list.id && !t.completed && (!starredOnly || t.starred))
      .sort((a, b) => a.order - b.order)
      .map((t) => t.id);
  }
  return columns;
}

function findTaskListId(columns: Record<string, string[]>, taskId: string): string | null {
  for (const [listId, ids] of Object.entries(columns)) {
    if (ids.includes(taskId)) return listId;
  }
  return null;
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "TwoDue" },
    {
      name: "description",
      content: "Do your things, see stupid things",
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
  const now = useNow();

  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);
  const [draftListOrder, setDraftListOrder] = useState<string[] | null>(null);
  const [draftColumns, setDraftColumns] = useState<Record<string, string[]> | null>(null);

  const activeDragRef = useRef<ActiveDrag | null>(null);
  const draftListOrderRef = useRef<string[] | null>(null);
  const draftColumnsRef = useRef<Record<string, string[]> | null>(null);

  const clearDragState = () => {
    activeDragRef.current = null;
    draftListOrderRef.current = null;
    draftColumnsRef.current = null;
    setActiveDrag(null);
    setDraftListOrder(null);
    setDraftColumns(null);
  };

  const persistedVisibleLists = useMemo(
    () =>
      [...state.lists]
        .sort((a, b) => a.order - b.order)
        .filter((list) => list.visibleOnBoard),
    [state.lists],
  );

  const listById = useMemo(
    () => new Map(persistedVisibleLists.map((l) => [l.id, l])),
    [persistedVisibleLists],
  );

  const taskById = useMemo(
    () => new Map(state.tasks.map((t) => [t.id, t])),
    [state.tasks],
  );

  const visibleLists = useMemo(() => {
    if (!draftListOrder) return persistedVisibleLists;
    return draftListOrder
      .map((id) => listById.get(id))
      .filter((l): l is TaskList => Boolean(l));
  }, [draftListOrder, listById, persistedVisibleLists]);

  const isDraggingList = activeDrag?.kind === "list";

  const getTasksForList = (listId: string): TaskItem[] => {
    if (!draftColumns) {
      return state.tasks.filter((task) => task.listId === listId);
    }

    const activeIds = draftColumns[listId] ?? [];
    const activeTasks: TaskItem[] = activeIds
      .map((id, idx) => {
        const t = taskById.get(id);
        return t ? { ...t, listId, order: idx } : null;
      })
      .filter((t): t is TaskItem => Boolean(t));

    // Preserve completed tasks (and hidden non-starred tasks) belonging to this list
    const activeIdSet = new Set(activeIds);
    const otherTasksInList = state.tasks
      .filter((t) => {
        if (t.listId !== listId) return false;
        if (activeIdSet.has(t.id)) return false;
        // Hide the dragged task from its origin list if it moved to another column
        if (
          activeDrag?.kind === "task" &&
          t.id === activeDrag.task.id &&
          findTaskListId(draftColumns, t.id) !== listId
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.order - b.order)
      .map((t, idx) => ({ ...t, order: activeTasks.length + idx }));

    return [...activeTasks, ...otherTasksInList];
  };

  if (persistedVisibleLists.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <span className="text-5xl select-none">📝</span>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          no lists visible on your board
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          toggle a list back on from the sidebar, or create a brand new list to start
          checking things off.
        </p>
        <Button
          onClick={() => outletContext?.openCreateListDialog()}
          className="mt-5 rounded-full"
        >
          <Plus className="h-4 w-4" />
          create new list
        </Button>
      </div>
    );
  }

  return (
    <DragDropProvider
      onDragStart={(event) => {
        const { source } = event.operation;
        if (!source) return;

        if (source.type === "list") {
          const list = listById.get(String(source.id));
          if (!list) return;
          const nextOrder = persistedVisibleLists.map((l) => l.id);
          const drag: ActiveDrag = { kind: "list", list };
          activeDragRef.current = drag;
          draftListOrderRef.current = nextOrder;
          setActiveDrag(drag);
          setDraftListOrder(nextOrder);
        } else if (source.type === "task") {
          const task = taskById.get(String(source.id));
          if (!task) return;
          const columns = buildActiveColumns(persistedVisibleLists, state.tasks, starredOnly);
          const drag: ActiveDrag = { kind: "task", task, originListId: task.listId };
          activeDragRef.current = drag;
          draftColumnsRef.current = columns;
          setActiveDrag(drag);
          setDraftColumns(columns);
        }
      }}
      onDragOver={(event) => {
        const currentDrag = activeDragRef.current;
        if (!currentDrag) return;

        if (currentDrag.kind === "list") {
          const currentOrder = draftListOrderRef.current;
          if (!currentOrder) return;
          const nextOrder = move(currentOrder, event);
          if (nextOrder !== currentOrder) {
            draftListOrderRef.current = nextOrder;
            setDraftListOrder(nextOrder);
          }
        } else if (currentDrag.kind === "task") {
          const currentColumns = draftColumnsRef.current;
          if (!currentColumns) return;
          const nextColumns = move(currentColumns, event);
          if (nextColumns !== currentColumns) {
            draftColumnsRef.current = nextColumns;
            setDraftColumns(nextColumns);
          }
        }
      }}
      onDragEnd={(event) => {
        const currentDrag = activeDragRef.current;
        const currentListOrder = draftListOrderRef.current;
        const currentColumns = draftColumnsRef.current;

        if (!currentDrag || event.canceled) {
          clearDragState();
          return;
        }

        if (currentDrag.kind === "list" && currentListOrder) {
          const finalOrder = move(currentListOrder, event);
          clearDragState();
          reorderLists(finalOrder);
          return;
        }

        if (currentDrag.kind === "task" && currentColumns) {
          const finalColumns = move(currentColumns, event);
          const taskId = currentDrag.task.id;
          const targetListId = findTaskListId(finalColumns, taskId);
          clearDragState();

          if (targetListId) {
            const orderedIds = finalColumns[targetListId] ?? [];
            if (targetListId === currentDrag.originListId) {
              reorderTasksInList(targetListId, orderedIds);
            } else {
              moveTask(taskId, targetListId, orderedIds);
            }
          }
          return;
        }

        clearDragState();
      }}
    >
      <div className="board-scroll h-full overflow-y-auto overflow-x-hidden p-2 pb-6 sm:p-5">
        <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          {visibleLists.map((list, index) => {
            const listTasks = getTasksForList(list.id);
            const nonce =
              outletContext?.quickCreateRequest?.listId === list.id
                ? outletContext.quickCreateRequest.nonce
                : undefined;

            return (
              <SortableTaskListCard
                key={list.id}
                index={index}
                list={list}
                tasks={listTasks}
                now={now}
                starredOnly={starredOnly}
                soundEnabled={state.preferences.soundEnabled}
                quickCreateNonce={nonce}
                collapsedForListDrag={isDraggingList}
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

          {/* Add new list card */}
          <button
            type="button"
            onClick={() => outletContext?.openCreateListDialog()}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/45 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-card hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="h-4 w-4" />
            New list
          </button>
        </div>
      </div>

      <DragOverlay>
        {activeDrag?.kind === "task" ? (
          <div className="w-[calc(100vw-2.5rem)] sm:w-[400px]">
            <TaskRow
              task={taskById.get(activeDrag.task.id) ?? activeDrag.task}
              now={now}
              isOverlay
              onEdit={() => {}}
              onToggleComplete={() => {}}
              onToggleStar={() => {}}
              onDelete={() => {}}
            />
          </div>
        ) : activeDrag?.kind === "list" ? (
          <div className="w-[calc(100vw-1.5rem)] sm:w-[420px]">
            <TaskListCard
              list={activeDrag.list}
              tasks={getTasksForList(activeDrag.list.id)}
              now={now}
              starredOnly={starredOnly}
              soundEnabled={false}
              isOverlay
              collapsedForListDrag
              onCreateTask={() => {}}
              onUpdateTask={() => {}}
              onToggleTaskCompleted={() => ({ becameCompleted: false, taskTitle: "" })}
              onToggleTaskStarred={() => {}}
              onDeleteTask={() => {}}
              onClearCompleted={() => {}}
              onRenameList={() => {}}
              onDeleteList={() => {}}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DragDropProvider>
  );
}
