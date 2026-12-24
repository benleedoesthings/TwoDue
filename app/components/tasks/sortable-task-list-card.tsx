import { useSortable } from "@dnd-kit/react/sortable";
import { TaskListCard, type TaskListCardProps } from "./task-list-card";

// Numeric equivalent of CollisionPriority.Low from @dnd-kit/abstract
// so task-to-task collisions take precedence over column container collisions.
const COLLISION_PRIORITY_LOW = 1;

export interface SortableTaskListCardProps extends TaskListCardProps {
  index: number;
}

export function SortableTaskListCard({
  index,
  list,
  ...props
}: SortableTaskListCardProps) {
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: list.id,
    index,
    type: "list",
    accept: ["list", "task"],
    collisionPriority: COLLISION_PRIORITY_LOW,
    data: { kind: "list", listId: list.id, list },
  });

  return (
    <TaskListCard
      {...props}
      list={list}
      cardRef={ref}
      headerHandleRef={handleRef}
      isDragging={isDragging}
      isDropTarget={isDropTarget}
    />
  );
}
