import { useSortable } from "@dnd-kit/react/sortable";
import { cn } from "~/lib/utils";
import type { TaskItem } from "~/types/todo";
import { TaskQuickEntry } from "./task-quick-entry";
import { TaskRow } from "./task-row";

export interface SortableTaskRowProps {
  task: TaskItem;
  index: number;
  listId: string;
  isEditing: boolean;
  onEdit: () => void;
  onSaveEdit: (values: {
    title: string;
    details?: string;
    dueDate?: string;
    starred: boolean;
  }) => void;
  onCloseEdit: () => void;
  onToggleComplete: (checkboxEl: HTMLElement | null, rowEl: HTMLElement | null) => void;
  onToggleStar: () => void;
  onDelete: () => void;
}

export function SortableTaskRow({
  task,
  index,
  listId,
  isEditing,
  onEdit,
  onSaveEdit,
  onCloseEdit,
  onToggleComplete,
  onToggleStar,
  onDelete,
}: SortableTaskRowProps) {
  const { ref, handleRef, isDragging } = useSortable({
    id: task.id,
    index,
    group: listId,
    type: "task",
    accept: "task",
    data: { kind: "task", listId, task },
  });

  return (
    <div
      ref={ref}
      data-dragging={isDragging ? "true" : undefined}
      className={cn("transition-opacity", isEditing && "my-0.5", isDragging && "opacity-30")}
    >
      {isEditing ? (
        <TaskQuickEntry
          mode="edit"
          task={task}
          dragHandleRef={handleRef}
          isDragging={isDragging}
          onSave={onSaveEdit}
          onDelete={onDelete}
          onToggleComplete={onToggleComplete}
          onClose={onCloseEdit}
        />
      ) : (
        <TaskRow
          task={task}
          isDraggable
          onEdit={onEdit}
          onToggleComplete={onToggleComplete}
          onToggleStar={onToggleStar}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}
