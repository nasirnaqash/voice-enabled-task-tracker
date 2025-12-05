import { useMemo } from "react";
import { format, isToday, isTomorrow, isPast } from "date-fns";
import { Calendar, Pencil, Trash2 } from "lucide-react";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { useAppDispatch, useAppSelector } from "../../hooks/useAppDispatch";
import { openTaskForm } from "../../store/uiSlice";
import type { Task, TaskPriority, TaskStatus } from "../../types";
import { STATUS_LABELS, PRIORITY_LABELS } from "../../types";

interface TaskListProps {
  onDeleteTask: (id: string) => void;
}

const priorityVariantMap: Record<TaskPriority, "low" | "medium" | "high" | "urgent"> = {
  low: "low",
  medium: "medium",
  high: "high",
  urgent: "urgent",
};

function formatDueDate(dateString: string | null): string | null {
  if (!dateString) return null;
  const date = new Date(dateString);
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return format(date, "MMM d, yyyy");
}

function isDueDateOverdue(dateString: string | null): boolean {
  if (!dateString) return false;
  const date = new Date(dateString);
  return isPast(date) && !isToday(date);
}

interface TaskRowProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

function TaskRow({ task, onEdit, onDelete }: TaskRowProps) {
  const formattedDate = formatDueDate(task.dueDate);
  const isOverdue = isDueDateOverdue(task.dueDate);

  return (
    <tr className="group hover:bg-muted/50 border-b">
      <td className="py-3 px-4">
        <div className="flex flex-col gap-1">
          <span className="font-medium">{task.title}</span>
          {task.description && (
            <span className="text-sm text-muted-foreground line-clamp-1">
              {task.description}
            </span>
          )}
        </div>
      </td>
      <td className="py-3 px-4">
        <span className="text-sm">{STATUS_LABELS[task.status]}</span>
      </td>
      <td className="py-3 px-4">
        <Badge variant={priorityVariantMap[task.priority]}>
          {PRIORITY_LABELS[task.priority]}
        </Badge>
      </td>
      <td className="py-3 px-4">
        {formattedDate ? (
          <div
            className={`flex items-center gap-1 text-sm ${
              isOverdue ? "text-destructive" : "text-muted-foreground"
            }`}
          >
            <Calendar className="h-4 w-4" />
            {formattedDate}
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">-</span>
        )}
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onEdit(task)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive"
            onClick={() => onDelete(task.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

export function TaskList({ onDeleteTask }: TaskListProps) {
  const dispatch = useAppDispatch();
  const tasks = useAppSelector((state) => state.tasks.items);

  const groupedTasks = useMemo(() => {
    const statuses: TaskStatus[] = ["todo", "in_progress", "done"];
    return statuses.map((status) => ({
      status,
      tasks: tasks
        .filter((t) => t.status === status)
        .sort((a, b) => a.position - b.position),
    }));
  }, [tasks]);

  const handleEdit = (task: Task) => {
    dispatch(openTaskForm(task));
  };

  return (
    <div className="space-y-6">
      {groupedTasks.map(({ status, tasks }) => (
        <div key={status} className="rounded-lg border overflow-hidden">
          <div className="bg-muted px-4 py-2 border-b">
            <h3 className="font-semibold text-sm">
              {STATUS_LABELS[status]}{" "}
              <span className="text-muted-foreground font-normal">({tasks.length})</span>
            </h3>
          </div>

          {tasks.length > 0 ? (
            <table className="w-full">
              <thead className="bg-muted/30">
                <tr className="text-left text-sm text-muted-foreground">
                  <th className="py-2 px-4 font-medium">Task</th>
                  <th className="py-2 px-4 font-medium w-28">Status</th>
                  <th className="py-2 px-4 font-medium w-28">Priority</th>
                  <th className="py-2 px-4 font-medium w-36">Due Date</th>
                  <th className="py-2 px-4 font-medium w-24">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onEdit={handleEdit}
                    onDelete={onDeleteTask}
                  />
                ))}
              </tbody>
            </table>
          ) : (
            <div className="py-8 text-center text-muted-foreground text-sm">
              No tasks in this column
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
