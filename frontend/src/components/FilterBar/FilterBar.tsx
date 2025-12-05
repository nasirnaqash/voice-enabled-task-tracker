import { useState, useEffect } from "react";
import { Search, X, LayoutGrid, List } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { useAppDispatch, useAppSelector } from "../../hooks/useAppDispatch";
import { setFilters, clearFilters, fetchTasks } from "../../store/tasksSlice";
import { setViewMode } from "../../store/uiSlice";
import type { TaskStatus, TaskPriority, ViewMode } from "../../types";

const statusOptions = [
  { value: "", label: "All Statuses" },
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
];

const priorityOptions = [
  { value: "", label: "All Priorities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export function FilterBar() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((state) => state.tasks.filters);
  const viewMode = useAppSelector((state) => state.ui.viewMode);

  const [search, setSearch] = useState(filters.search || "");
  const [status, setStatus] = useState<TaskStatus | "">(filters.status || "");
  const [priority, setPriority] = useState<TaskPriority | "">(filters.priority || "");

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== filters.search) {
        const newFilters = { ...filters, search: search || undefined };
        dispatch(setFilters(newFilters));
        dispatch(fetchTasks(newFilters));
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search, filters, dispatch]);

  const handleStatusChange = (value: string) => {
    const newStatus = value as TaskStatus | "";
    setStatus(newStatus);
    const newFilters = { ...filters, status: newStatus || undefined };
    dispatch(setFilters(newFilters));
    dispatch(fetchTasks(newFilters));
  };

  const handlePriorityChange = (value: string) => {
    const newPriority = value as TaskPriority | "";
    setPriority(newPriority);
    const newFilters = { ...filters, priority: newPriority || undefined };
    dispatch(setFilters(newFilters));
    dispatch(fetchTasks(newFilters));
  };

  const handleClearFilters = () => {
    setSearch("");
    setStatus("");
    setPriority("");
    dispatch(clearFilters());
    dispatch(fetchTasks({}));
  };

  const handleViewModeChange = (mode: ViewMode) => {
    dispatch(setViewMode(mode));
  };

  const hasActiveFilters = search || status || priority;

  return (
    <div className="flex flex-wrap items-center gap-3 mb-6">
      {/* Search */}
      <div className="relative flex-1 min-w-[200px] max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Status filter */}
      <Select
        value={status}
        onChange={(e) => handleStatusChange(e.target.value)}
        options={statusOptions}
        className="w-36"
      />

      {/* Priority filter */}
      <Select
        value={priority}
        onChange={(e) => handlePriorityChange(e.target.value)}
        options={priorityOptions}
        className="w-36"
      />

      {/* Clear filters */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={handleClearFilters}>
          <X className="h-4 w-4 mr-1" />
          Clear
        </Button>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* View mode toggle */}
      <div className="flex items-center border rounded-lg p-1">
        <Button
          variant={viewMode === "board" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => handleViewModeChange("board")}
          className="h-8"
        >
          <LayoutGrid className="h-4 w-4 mr-1" />
          Board
        </Button>
        <Button
          variant={viewMode === "list" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => handleViewModeChange("list")}
          className="h-8"
        >
          <List className="h-4 w-4 mr-1" />
          List
        </Button>
      </div>
    </div>
  );
}
