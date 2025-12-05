import { useMemo } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useState } from "react";
import { TaskCard } from "../TaskCard/TaskCard";
import { useAppDispatch, useAppSelector } from "../../hooks/useAppDispatch";
import { updateTaskPosition, optimisticMoveTask, fetchTasks } from "../../store/tasksSlice";
import { openTaskForm } from "../../store/uiSlice";
import type { Task, TaskStatus } from "../../types";
import { STATUS_LABELS, STATUS_COLORS } from "../../types";

interface ColumnProps {
  status: TaskStatus;
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

function Column({ status, tasks, onEdit, onDelete }: ColumnProps) {
  return (
    <div className={`flex flex-col rounded-lg ${STATUS_COLORS[status]} p-3 min-w-[300px] max-w-[350px]`}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-sm">{STATUS_LABELS[status]}</h2>
        <span className="text-xs text-muted-foreground bg-background px-2 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>

      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-2 min-h-[100px]">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>
    </div>
  );
}

interface TaskBoardProps {
  onDeleteTask: (id: string) => void;
}

export function TaskBoard({ onDeleteTask }: TaskBoardProps) {
  const dispatch = useAppDispatch();
  const tasks = useAppSelector((state) => state.tasks.items);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const columns = useMemo(() => {
    const statuses: TaskStatus[] = ["todo", "in_progress", "done"];
    return statuses.map((status) => ({
      status,
      tasks: tasks
        .filter((t) => t.status === status)
        .sort((a, b) => a.position - b.position),
    }));
  }, [tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id);
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeTask = tasks.find((t) => t.id === active.id);
    const overTask = tasks.find((t) => t.id === over.id);

    if (!activeTask) return;

    // Determine target status
    let targetStatus: TaskStatus;
    let targetPosition: number;

    if (overTask) {
      targetStatus = overTask.status;
      targetPosition = overTask.position;
    } else {
      // Dropping on empty column or column header
      const overId = over.id as string;
      if (["todo", "in_progress", "done"].includes(overId)) {
        targetStatus = overId as TaskStatus;
        const columnTasks = tasks.filter((t) => t.status === targetStatus);
        targetPosition = columnTasks.length;
      } else {
        return;
      }
    }

    // Optimistic update
    if (activeTask.status !== targetStatus || activeTask.position !== targetPosition) {
      dispatch(
        optimisticMoveTask({
          taskId: activeTask.id,
          newStatus: targetStatus,
          newPosition: targetPosition,
        })
      );
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) {
      // Cancelled - refetch to restore
      dispatch(fetchTasks({}));
      return;
    }

    const activeTask = tasks.find((t) => t.id === active.id);
    if (!activeTask) return;

    // Determine final position
    let targetStatus: TaskStatus;
    let targetPosition: number;

    const overTask = tasks.find((t) => t.id === over.id);

    if (overTask) {
      targetStatus = overTask.status;
      targetPosition = overTask.position;
    } else {
      const overId = over.id as string;
      if (["todo", "in_progress", "done"].includes(overId)) {
        targetStatus = overId as TaskStatus;
        const columnTasks = tasks.filter((t) => t.status === targetStatus);
        targetPosition = columnTasks.length;
      } else {
        dispatch(fetchTasks({}));
        return;
      }
    }

    // API call to persist
    try {
      await dispatch(
        updateTaskPosition({
          id: activeTask.id,
          data: {
            status: targetStatus,
            position: targetPosition,
          },
        })
      ).unwrap();
    } catch {
      // On error, refetch to restore correct state
      dispatch(fetchTasks({}));
    }
  };

  const handleEdit = (task: Task) => {
    dispatch(openTaskForm(task));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map(({ status, tasks }) => (
          <Column
            key={status}
            status={status}
            tasks={tasks}
            onEdit={handleEdit}
            onDelete={onDeleteTask}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? (
          <div className="rotate-3 opacity-90">
            <TaskCard
              task={activeTask}
              onEdit={() => {}}
              onDelete={() => {}}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
