import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  GripVertical,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Input } from "~/components/ui/input";
import { triggerStupidAnimation } from "~/lib/animation-bus";
import { playAnimationSfx } from "~/lib/sfx";
import { cn } from "~/lib/utils";
import type { TaskItem, TaskList, TaskRecurrence } from "~/types/todo";
import { SortableTaskRow } from "./sortable-task-row";
import { TaskQuickEntry } from "./task-quick-entry";
import { TaskRow } from "./task-row";

export interface TaskListCardProps {
  list: TaskList;
  tasks: TaskItem[];
  now?: Date;
  starredOnly: boolean;
  soundEnabled: boolean;
  quickCreateNonce?: number;
  cardRef?: (element: Element | null) => void;
  headerHandleRef?: (element: Element | null) => void;
  isDragging?: boolean;
  isDropTarget?: boolean;
  isOverlay?: boolean;
  collapsedForListDrag?: boolean;
  onQuickCreateHandled?: () => void;
  onCreateTask: (input: {
    listId: string;
    title: string;
    details?: string;
    dueDate?: string;
    dueTime?: string;
    recurrence?: TaskRecurrence;
    starred?: boolean;
  }) => void;
  onUpdateTask: (
    taskId: string,
    patch: {
      title?: string;
      details?: string;
      dueDate?: string;
      dueTime?: string;
      recurrence?: TaskRecurrence;
      starred?: boolean;
    },
  ) => void;
  onToggleTaskCompleted: (taskId: string) => { becameCompleted: boolean; taskTitle: string };
  onToggleTaskStarred: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onClearCompleted: (listId: string) => void;
  onRenameList: (listId: string, name: string) => void;
  onDeleteList: (listId: string) => void;
}

function getSafeRect(el: HTMLElement | null): DOMRect {
  if (el) return el.getBoundingClientRect();
  return new DOMRect(window.innerWidth / 2, window.innerHeight / 2, 24, 24);
}

export function TaskListCard({
  list,
  tasks,
  now,
  starredOnly,
  soundEnabled,
  quickCreateNonce,
  cardRef,
  headerHandleRef,
  isDragging = false,
  isDropTarget = false,
  isOverlay = false,
  collapsedForListDrag = false,
  onQuickCreateHandled,
  onCreateTask,
  onUpdateTask,
  onToggleTaskCompleted,
  onToggleTaskStarred,
  onDeleteTask,
  onClearCompleted,
  onRenameList,
  onDeleteList,
}: TaskListCardProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [completedOpen, setCompletedOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(list.name);

  useEffect(() => {
    if (quickCreateNonce) {
      setEditingTaskId(null);
      setIsCreating(true);
      onQuickCreateHandled?.();
    }
  }, [quickCreateNonce, onQuickCreateHandled]);

  const sortedTasks = [...tasks].sort((a, b) => a.order - b.order);
  const activeTasks = sortedTasks.filter(
    (t) => !t.completed && (!starredOnly || t.starred),
  );
  const completedTasks = starredOnly ? [] : sortedTasks.filter((t) => t.completed);

  const handleToggleComplete = (
    task: TaskItem,
    checkboxEl: HTMLElement | null,
    rowEl: HTMLElement | null,
  ) => {
    const checkboxRect = getSafeRect(checkboxEl);
    const rowRect = getSafeRect(rowEl);
    const { becameCompleted, taskTitle } = onToggleTaskCompleted(task.id);

    if (becameCompleted) {
      const event = triggerStupidAnimation({
        taskTitle: taskTitle || task.title,
        checkboxRect,
        rowRect,
      });
      playAnimationSfx(event.animationId, soundEnabled);
    }
  };

  const submitRename = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (trimmed) {
      onRenameList(list.id, trimmed);
    }
    setRenameOpen(false);
  };

  return (
    <section
      ref={cardRef}
      aria-label={list.name}
      data-dragging={isDragging ? "true" : undefined}
      className={cn(
        "flex w-full min-w-0 flex-col rounded-2xl border border-border/80 bg-card shadow-xs transition-shadow",
        isDragging && "opacity-35",
        isDropTarget && !isDragging && "ring-2 ring-primary/35",
        isOverlay && "cursor-grabbing shadow-2xl ring-2 ring-primary/35 sm:rotate-[1deg]",
      )}
    >
      {/* Card Header */}
      <div
        className={cn(
          "flex items-center justify-between gap-2 px-4",
          collapsedForListDrag ? "py-2.5" : "pt-3.5 pb-1.5",
        )}
      >
        <div
          ref={headerHandleRef}
          aria-label={headerHandleRef ? `Drag "${list.name}" list` : undefined}
          className={cn(
            "group/header -ml-1.5 flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors",
            (headerHandleRef || isOverlay) &&
              "cursor-grab select-none touch-none hover:bg-muted/60 active:cursor-grabbing",
            isOverlay && "cursor-grabbing",
          )}
        >
          {(headerHandleRef || isOverlay) && (
            <GripVertical
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-muted-foreground/45 transition-colors group-hover/header:text-muted-foreground"
            />
          )}
          <h2 className="truncate text-[19px] font-semibold tracking-tight text-foreground">
            {list.name}
          </h2>
        </div>

        {collapsedForListDrag && (
          <span
            data-testid="collapsed-task-count"
            className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
          >
            {activeTasks.length}
          </span>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Options for ${list.name}`}
                className="rounded-full text-muted-foreground hover:text-foreground"
              />
            }
          >
            <MoreVertical className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem
              onClick={() => {
                setRenameValue(list.name);
                setRenameOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
              Rename list
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={completedTasks.length === 0}
              onClick={() => onClearCompleted(list.id)}
            >
              <CheckCircle2 className="h-4 w-4" />
              Delete all completed
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDeleteList(list.id)}
            >
              <Trash2 className="h-4 w-4" />
              Delete list
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className={cn("px-2 pb-1", collapsedForListDrag && "hidden")}>
        <button
          type="button"
          onClick={() => {
            if (isOverlay) return;
            setEditingTaskId(null);
            setIsCreating(true);
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.75px] border-primary/80">
            <Plus className="h-3 w-3" strokeWidth={2.5} />
          </span>
          add task
        </button>
      </div>

      {/* Task body */}
      <div
        data-testid="task-list-body"
        className={cn(
          "flex flex-1 flex-col gap-0.5 px-2 pb-3",
          collapsedForListDrag && "hidden",
        )}
      >
        {isCreating && !isOverlay && (
          <div className="mb-1">
            <TaskQuickEntry
              mode="create"
              now={now}
              defaultStarred={starredOnly}
              onSave={(values) =>
                onCreateTask({
                  listId: list.id,
                  ...values,
                })
              }
              onClose={() => setIsCreating(false)}
            />
          </div>
        )}

        {activeTasks.length === 0 && !isCreating && (
          <div className="flex flex-col items-center justify-center px-4 py-8 text-center">
            <span className="text-3xl select-none">
              {completedTasks.length > 0 ? "🎉" : "✨"}
            </span>
            <p className="mt-2 text-sm font-medium text-foreground">
              {starredOnly
                ? "no starred tasks here"
                : completedTasks.length > 0
                  ? "all tasks complete!"
                  : "no tasks yet"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {starredOnly
                ? "star a task to see it here"
                : "click \"add task\" to get started"}
            </p>
          </div>
        )}

        {activeTasks.map((task, index) =>
          isOverlay ? (
            <TaskRow
              key={task.id}
              task={task}
              now={now}
              onEdit={() => {}}
              onToggleComplete={() => {}}
              onToggleStar={() => {}}
              onDelete={() => {}}
            />
          ) : (
            <SortableTaskRow
              key={task.id}
              task={task}
              now={now}
              index={index}
              listId={list.id}
              isEditing={editingTaskId === task.id}
              onEdit={() => {
                setIsCreating(false);
                setEditingTaskId(task.id);
              }}
              onSaveEdit={(values) => onUpdateTask(task.id, values)}
              onCloseEdit={() => setEditingTaskId(null)}
              onToggleComplete={(checkboxEl, rowEl) => {
                if (editingTaskId === task.id) setEditingTaskId(null);
                handleToggleComplete(task, checkboxEl, rowEl);
              }}
              onToggleStar={() => onToggleTaskStarred(task.id)}
              onDelete={() => onDeleteTask(task.id)}
            />
          ),
        )}

        {/* Collapsible Completed (N) footer */}
        {completedTasks.length > 0 && (
          <Collapsible
            open={completedOpen}
            onOpenChange={setCompletedOpen}
            className="mt-2 border-t border-border/70 pt-2"
          >
            <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground">
              <span>completed ({completedTasks.length})</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform duration-150",
                  completedOpen && "rotate-180",
                )}
              />
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-1 flex flex-col gap-0.5">
              {completedTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onEdit={() => {}}
                  onToggleComplete={(checkboxEl, rowEl) =>
                    handleToggleComplete(task, checkboxEl, rowEl)
                  }
                  onToggleStar={() => onToggleTaskStarred(task.id)}
                  onDelete={() => onDeleteTask(task.id)}
                />
              ))}
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>

      {/* Rename List Dialog */}
      {!isOverlay && (
        <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Rename list</DialogTitle>
            </DialogHeader>
            <form onSubmit={submitRename} className="grid gap-4">
              <Input
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                placeholder="List name"
                aria-label="List name"
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setRenameOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={!renameValue.trim()}>
                  Save
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
