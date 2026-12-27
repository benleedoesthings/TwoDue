import { useEffect, useRef, useState } from "react";
import { Calendar, Check, GripVertical, Repeat, Star, Trash2, X } from "lucide-react";
import {
  areRecurrencesEqual,
  formatDueLabel,
  formatRecurrenceSummary,
  getOffsetLocalDate,
} from "~/lib/recurrence";
import { cn } from "~/lib/utils";
import type { TaskItem, TaskRecurrence } from "~/types/todo";
import { TaskScheduleDialog } from "./task-schedule-dialog";

export interface TaskQuickEntrySaveValues {
  title: string;
  details?: string;
  dueDate?: string;
  dueTime?: string;
  recurrence?: TaskRecurrence;
  starred: boolean;
}

interface BaseQuickEntryProps {
  now?: Date;
  onClose: () => void;
}

interface CreateQuickEntryProps extends BaseQuickEntryProps {
  mode: "create";
  defaultStarred?: boolean;
  onSave: (values: TaskQuickEntrySaveValues) => void;
}

interface EditQuickEntryProps extends BaseQuickEntryProps {
  mode: "edit";
  task: TaskItem;
  dragHandleRef?: (element: Element | null) => void;
  isDragging?: boolean;
  onSave: (values: TaskQuickEntrySaveValues) => void;
  onDelete: () => void;
  onToggleComplete: (checkboxEl: HTMLElement | null, rowEl: HTMLElement | null) => void;
}

export type TaskQuickEntryProps = CreateQuickEntryProps | EditQuickEntryProps;

export function TaskQuickEntry(props: TaskQuickEntryProps) {
  const isEdit = props.mode === "edit";
  const [title, setTitle] = useState(isEdit ? props.task.title : "");
  const [details, setDetails] = useState(isEdit ? props.task.details ?? "" : "");
  const [dueDate, setDueDate] = useState(isEdit ? props.task.dueDate ?? "" : "");
  const [dueTime, setDueTime] = useState(isEdit ? props.task.dueTime ?? "" : "");
  const [recurrence, setRecurrence] = useState<TaskRecurrence | undefined>(
    isEdit ? props.task.recurrence : undefined,
  );
  const [starred, setStarred] = useState(
    isEdit ? props.task.starred : Boolean(props.defaultStarred),
  );
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const checkboxRef = useRef<HTMLButtonElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const detailsRef = useRef<HTMLTextAreaElement | null>(null);
  const didCancelOrCommitRef = useRef(false);
  const isDraggingRef = useRef(false);
  const isPointerDownOnHandleRef = useRef(false);
  const isScheduleDialogOpenRef = useRef(false);
  const isOutsidePointerDownRef = useRef(false);

  isDraggingRef.current = Boolean(isEdit && props.isDragging);

  const openScheduleDialog = () => {
    isScheduleDialogOpenRef.current = true;
    setScheduleDialogOpen(true);
  };

  const handleScheduleDialogOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      isScheduleDialogOpenRef.current = true;
    }
    setScheduleDialogOpen(nextOpen);
  };

  const handleScheduleDialogOpenChangeComplete = (nextOpen: boolean) => {
    if (!nextOpen) {
      isScheduleDialogOpenRef.current = false;
    }
  };

  useEffect(() => {
    titleInputRef.current?.focus();
    if (isEdit && titleInputRef.current) {
      const len = titleInputRef.current.value.length;
      titleInputRef.current.setSelectionRange(len, len);
    }
  }, [isEdit]);

  // Reset handle pointer flag on pointer release anywhere in window
  useEffect(() => {
    if (!isEdit) return;
    const clearHandlePointer = () => {
      isPointerDownOnHandleRef.current = false;
    };
    window.addEventListener("pointerup", clearHandlePointer);
    window.addEventListener("pointercancel", clearHandlePointer);
    return () => {
      window.removeEventListener("pointerup", clearHandlePointer);
      window.removeEventListener("pointercancel", clearHandlePointer);
    };
  }, [isEdit]);

  // Auto-size details textarea smoothly
  useEffect(() => {
    const el = detailsRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(20, el.scrollHeight)}px`;
  }, [details]);

  const buildSaveValues = (resolvedTitle: string): TaskQuickEntrySaveValues => {
    const nextDueDate = dueDate || undefined;
    return {
      title: resolvedTitle,
      details: details.trim() || undefined,
      dueDate: nextDueDate,
      dueTime: nextDueDate && dueTime ? dueTime : undefined,
      recurrence: nextDueDate ? recurrence : undefined,
      starred,
    };
  };

  const flushDirtyEdit = () => {
    if (props.mode !== "edit") return;
    const nextValues = buildSaveValues(title.trim() || props.task.title);
    const isDirty =
      nextValues.title !== props.task.title ||
      nextValues.details !== props.task.details ||
      nextValues.dueDate !== props.task.dueDate ||
      nextValues.dueTime !== props.task.dueTime ||
      !areRecurrencesEqual(nextValues.recurrence, props.task.recurrence) ||
      nextValues.starred !== props.task.starred;
    if (isDirty) {
      props.onSave(nextValues);
    }
  };

  const commitAndClose = () => {
    if (didCancelOrCommitRef.current) return;
    if (
      isDraggingRef.current ||
      isPointerDownOnHandleRef.current ||
      isScheduleDialogOpenRef.current
    ) {
      return;
    }
    didCancelOrCommitRef.current = true;
    const trimmedTitle = title.trim();
    if (trimmedTitle) {
      props.onSave(buildSaveValues(trimmedTitle));
    } else if (isEdit) {
      // Keep original title if accidentally blanked during blur
      props.onSave(buildSaveValues(props.task.title));
    }
    props.onClose();
  };

  const commitRef = useRef(commitAndClose);
  commitRef.current = commitAndClose;

  // Save & close on outside click, deferring past pointerup/click so targets below the row don't shift mid-click
  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        isDraggingRef.current ||
        isPointerDownOnHandleRef.current ||
        isScheduleDialogOpenRef.current
      ) {
        return;
      }
      const container = containerRef.current;
      if (!container) return;
      if (!container.contains(event.target as Node)) {
        isOutsidePointerDownRef.current = true;
      }
    };

    const handlePointerUp = () => {
      if (!isOutsidePointerDownRef.current) return;
      isOutsidePointerDownRef.current = false;
      window.setTimeout(() => {
        if (
          didCancelOrCommitRef.current ||
          isDraggingRef.current ||
          isPointerDownOnHandleRef.current ||
          isScheduleDialogOpenRef.current
        ) {
          return;
        }
        commitRef.current();
      }, 0);
    };

    const handlePointerCancel = () => {
      isOutsidePointerDownRef.current = false;
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("pointerup", handlePointerUp);
    document.addEventListener("pointercancel", handlePointerCancel);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, []);

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const trimmed = title.trim();
      if (props.mode === "create") {
        if (!trimmed) {
          didCancelOrCommitRef.current = true;
          props.onClose();
          return;
        }
        props.onSave(buildSaveValues(trimmed));
        // Reset cleanly for rapid Google Tasks–style entry
        setTitle("");
        setDetails("");
        setDueDate("");
        setDueTime("");
        setRecurrence(undefined);
        setStarred(Boolean(props.defaultStarred));
        titleInputRef.current?.focus();
      } else {
        commitAndClose();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      didCancelOrCommitRef.current = true;
      props.onClose();
    }
  };

  const handleDetailsKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      didCancelOrCommitRef.current = true;
      props.onClose();
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (
      isDraggingRef.current ||
      isPointerDownOnHandleRef.current ||
      isScheduleDialogOpenRef.current ||
      isOutsidePointerDownRef.current
    ) {
      return;
    }
    const nextTarget = e.relatedTarget as Node | null;
    if (nextTarget && containerRef.current?.contains(nextTarget)) {
      return;
    }
    // Wait a tick so clicking internal non-focusable buttons doesn't prematurely commit
    window.setTimeout(() => {
      if (
        didCancelOrCommitRef.current ||
        isDraggingRef.current ||
        isPointerDownOnHandleRef.current ||
        isScheduleDialogOpenRef.current ||
        isOutsidePointerDownRef.current ||
        !containerRef.current ||
        containerRef.current.contains(document.activeElement)
      ) {
        return;
      }
      commitRef.current();
    }, 0);
  };

  const today = getOffsetLocalDate(0, props.now);
  const tomorrow = getOffsetLocalDate(1, props.now);
  const dueMeta = dueDate
    ? formatDueLabel(dueDate, dueTime || undefined, props.now)
    : null;
  const recurrenceSummary = recurrence
    ? formatRecurrenceSummary(recurrence, dueDate || undefined, props.now)
    : undefined;
  const showDragHandle = isEdit && Boolean(props.dragHandleRef);

  return (
    <div
      ref={containerRef}
      data-testid={isEdit ? "task-quick-entry-edit" : "task-quick-entry-create"}
      onBlur={handleBlur}
      className={cn(
        "group relative flex gap-2 rounded-xl bg-accent/70 py-2.5 pr-2.5 ring-1 ring-primary/25 transition-colors dark:bg-accent/55",
        showDragHandle ? "pl-2" : "gap-3 px-3",
      )}
    >
      {/* Dedicated left drag handle while editing */}
      {isEdit && props.dragHandleRef && (
        <button
          ref={props.dragHandleRef}
          type="button"
          aria-label={`Drag "${props.task.title}"`}
          onPointerDown={() => {
            isPointerDownOnHandleRef.current = true;
            flushDirtyEdit();
          }}
          onClick={(e) => e.stopPropagation()}
          className="mt-0.5 flex h-[18px] w-4 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground/70 transition-colors touch-none hover:bg-background/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
      )}

      {/* Circular checkbox slot (live in edit mode, visual indicator in create mode) */}
      <div className="pt-0.5">
        {isEdit ? (
          <button
            ref={checkboxRef}
            type="button"
            aria-label={`Mark "${props.task.title}" as completed`}
            onClick={(e) => {
              e.stopPropagation();
              flushDirtyEdit();
              didCancelOrCommitRef.current = true;
              props.onToggleComplete(checkboxRef.current, containerRef.current);
            }}
            className="flex h-[18px] w-[18px] items-center justify-center rounded-full border-[1.75px] border-muted-foreground/70 text-primary transition-all hover:border-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Check
              className="h-3 w-3 opacity-0 transition-opacity hover:opacity-100"
              strokeWidth={3}
            />
          </button>
        ) : (
          <div
            aria-hidden="true"
            className="h-[18px] w-[18px] rounded-full border-[1.75px] border-muted-foreground/50"
          />
        )}
      </div>

      {/* Inline Title + Details + Quick Controls */}
      <div className={cn("flex min-w-0 flex-1 flex-col gap-1", showDragHandle && "pl-0.5")}>
        <div className="flex items-start gap-2">
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleTitleKeyDown}
            placeholder="Title"
            aria-label="Task title"
            className="w-full min-w-0 bg-transparent text-base font-medium leading-6 text-foreground placeholder:text-muted-foreground/75 focus:outline-none"
          />

          <button
            type="button"
            aria-label={starred ? "Remove star" : "Add star"}
            onClick={() => setStarred((prev) => !prev)}
            className={cn(
              "shrink-0 rounded-full p-1 transition-colors hover:bg-background/70",
              starred ? "text-primary" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Star
              className="h-4 w-4"
              fill={starred ? "currentColor" : "none"}
              strokeWidth={1.8}
            />
          </button>
        </div>

        <textarea
          ref={detailsRef}
          rows={1}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          onKeyDown={handleDetailsKeyDown}
          placeholder="Details"
          aria-label="Task details"
          className="w-full resize-none overflow-hidden bg-transparent text-sm leading-5 text-muted-foreground placeholder:text-muted-foreground/70 focus:outline-none"
        />

        {/* Google Tasks–style compact chips bar */}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {dueMeta ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full border bg-background text-[12px] font-medium",
                dueMeta.overdue
                  ? "border-destructive/40 text-destructive"
                  : "border-border text-foreground",
              )}
            >
              <button
                type="button"
                aria-label="Edit date and repeat"
                title={recurrenceSummary}
                onClick={openScheduleDialog}
                className="inline-flex items-center gap-1 rounded-l-full py-0.5 pr-1 pl-2 transition-colors hover:bg-muted/70"
              >
                <Calendar className="h-3 w-3 shrink-0" />
                <span>{dueMeta.label}</span>
                {recurrence && (
                  <Repeat
                    className="h-3 w-3 shrink-0 text-primary"
                    aria-label={recurrenceSummary}
                  />
                )}
              </button>
              <button
                type="button"
                aria-label="Clear due date"
                onClick={() => {
                  setDueDate("");
                  setDueTime("");
                  setRecurrence(undefined);
                }}
                className="mr-1 rounded-full p-0.5 hover:bg-muted"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setDueDate(today)}
                className="rounded-full border border-border bg-background/80 px-2 py-0.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDueDate(tomorrow)}
                className="rounded-full border border-border bg-background/80 px-2 py-0.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
              >
                Tomorrow
              </button>
            </>
          )}

          <button
            type="button"
            aria-label="Pick due date"
            onClick={openScheduleDialog}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          >
            <Calendar className="h-3 w-3" />
          </button>

          {isEdit && (
            <button
              type="button"
              aria-label={`Delete "${props.task.title}"`}
              onClick={() => {
                didCancelOrCommitRef.current = true;
                props.onDelete();
                props.onClose();
              }}
              className="ml-auto inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Unified Date, Time & Repeat Dialog */}
      <TaskScheduleDialog
        open={scheduleDialogOpen}
        onOpenChange={handleScheduleDialogOpenChange}
        onOpenChangeComplete={handleScheduleDialogOpenChangeComplete}
        finalFocusRef={titleInputRef}
        initialDueDate={dueDate || undefined}
        initialDueTime={dueTime || undefined}
        initialRecurrence={recurrence}
        onConfirm={(next) => {
          setDueDate(next.dueDate ?? "");
          setDueTime(next.dueTime ?? "");
          setRecurrence(next.recurrence);
        }}
      />
    </div>
  );
}
