import { useRef } from "react";
import { Calendar, Check, Star, Trash2 } from "lucide-react";
import { cn } from "~/lib/utils";
import type { TaskItem } from "~/types/todo";
import { formatDueDateLabel } from "./task-quick-entry";

interface TaskRowProps {
  task: TaskItem;
  onEdit: () => void;
  onToggleComplete: (checkboxEl: HTMLElement | null, rowEl: HTMLElement | null) => void;
  onToggleStar: () => void;
  onDelete: () => void;
}

export function TaskRow({
  task,
  onEdit,
  onToggleComplete,
  onToggleStar,
  onDelete,
}: TaskRowProps) {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const checkboxRef = useRef<HTMLButtonElement | null>(null);
  const dueMeta = task.dueDate ? formatDueDateLabel(task.dueDate) : null;

  return (
    <div
      ref={rowRef}
      role="button"
      tabIndex={0}
      onClick={() => {
        if (!task.completed) onEdit();
      }}
      onKeyDown={(e) => {
        if (!task.completed && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onEdit();
        }
      }}
      className={cn(
        "group relative flex items-start gap-3 rounded-xl px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        task.completed
          ? "hover:bg-muted/60"
          : "cursor-pointer hover:bg-muted/65",
      )}
    >
      {/* Google Tasks circular checkbox */}
      <button
        ref={checkboxRef}
        type="button"
        aria-label={
          task.completed
            ? `Mark "${task.title}" as incomplete`
            : `Mark "${task.title}" as completed`
        }
        onClick={(e) => {
          e.stopPropagation();
          onToggleComplete(checkboxRef.current, rowRef.current);
        }}
        className={cn(
          "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.75px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          task.completed
            ? "border-primary bg-primary text-primary-foreground hover:opacity-85"
            : "border-muted-foreground/70 text-primary hover:border-primary hover:bg-primary/10",
        )}
      >
        <Check
          className={cn(
            "h-3 w-3 transition-opacity",
            task.completed ? "opacity-100" : "opacity-0 group-hover:opacity-40 hover:opacity-100",
          )}
          strokeWidth={3}
        />
      </button>

      {/* Title, details, due chip */}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "break-words text-sm leading-5",
            task.completed ? "text-muted-foreground line-through" : "text-foreground",
          )}
        >
          {task.title}
        </p>

        {task.details && (
          <p className="mt-0.5 line-clamp-2 whitespace-pre-line break-words text-xs leading-4 text-muted-foreground">
            {task.details}
          </p>
        )}

        {dueMeta && !task.completed && (
          <span
            className={cn(
              "mt-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
              dueMeta.overdue
                ? "border-destructive/40 bg-destructive/5 text-destructive"
                : "border-border bg-background text-muted-foreground",
            )}
          >
            <Calendar className="h-3 w-3" />
            {dueMeta.label}
          </span>
        )}
      </div>

      {/* Right actions: Star or Delete */}
      <div className="flex shrink-0 items-center gap-0.5">
        {task.completed ? (
          <button
            type="button"
            aria-label={`Delete "${task.title}"`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="rounded-full p-1 text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : (
          <>
            <button
              type="button"
              aria-label={`Delete "${task.title}"`}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="rounded-full p-1 text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label={task.starred ? `Unstar "${task.title}"` : `Star "${task.title}"`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleStar();
              }}
              className={cn(
                "rounded-full p-1 transition-all hover:bg-background/80",
                task.starred
                  ? "text-primary opacity-100"
                  : "text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
              )}
            >
              <Star
                className="h-4 w-4"
                fill={task.starred ? "currentColor" : "none"}
                strokeWidth={1.8}
              />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
