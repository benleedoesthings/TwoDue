import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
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
import type { TaskItem, TaskList } from "~/types/todo";
import { TaskQuickEntry } from "./task-quick-entry";
import { TaskRow } from "./task-row";

export interface TaskListCardProps {
  list: TaskList;
  tasks: TaskItem[];
  starredOnly: boolean;
  soundEnabled: boolean;
  quickCreateNonce?: number;
  onQuickCreateHandled?: () => void;
  onCreateTask: (input: {
    listId: string;
    title: string;
    details?: string;
    dueDate?: string;
    starred?: boolean;
  }) => void;
  onUpdateTask: (
    taskId: string,
    patch: { title?: string; details?: string; dueDate?: string; starred?: boolean },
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
  starredOnly,
  soundEnabled,
  quickCreateNonce,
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
        animationId: "frog-invasion",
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
      aria-label={list.name}
      className="flex max-h-[calc(100vh-6rem)] w-[336px] shrink-0 flex-col rounded-2xl border border-border/80 bg-card shadow-xs sm:w-[356px]"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-1.5">
        <h2 className="truncate text-[17px] font-semibold tracking-tight text-foreground">
          {list.name}
        </h2>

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

      {/* Google Tasks signature "Add a task" button right on top */}
      <div className="px-2 pb-1">
        <button
          type="button"
          onClick={() => {
            setEditingTaskId(null);
            setIsCreating(true);
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.75px] border-primary/80">
            <Plus className="h-3 w-3" strokeWidth={2.5} />
          </span>
          Add a task
        </button>
      </div>

      {/* Scrollable task body */}
      <div className="board-scroll flex flex-1 flex-col gap-0.5 overflow-y-auto px-2 pb-3">
        {isCreating && (
          <div className="mb-1">
            <TaskQuickEntry
              mode="create"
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
                ? "No starred tasks here"
                : completedTasks.length > 0
                  ? "All tasks complete"
                  : "No tasks yet"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {starredOnly
                ? "Star a task to see it here."
                : "Click \"Add a task\" above to get started."}
            </p>
          </div>
        )}

        {activeTasks.map((task) =>
          editingTaskId === task.id ? (
            <div key={task.id} className="my-0.5">
              <TaskQuickEntry
                mode="edit"
                task={task}
                onSave={(values) => onUpdateTask(task.id, values)}
                onDelete={() => onDeleteTask(task.id)}
                onToggleComplete={(checkboxEl, rowEl) => {
                  setEditingTaskId(null);
                  handleToggleComplete(task, checkboxEl, rowEl);
                }}
                onClose={() => setEditingTaskId(null)}
              />
            </div>
          ) : (
            <TaskRow
              key={task.id}
              task={task}
              onEdit={() => {
                setIsCreating(false);
                setEditingTaskId(task.id);
              }}
              onToggleComplete={(checkboxEl, rowEl) =>
                handleToggleComplete(task, checkboxEl, rowEl)
              }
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
              <span>Completed ({completedTasks.length})</span>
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
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Rename list</DialogTitle>
            <DialogDescription>Give this list a new name.</DialogDescription>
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
    </section>
  );
}
