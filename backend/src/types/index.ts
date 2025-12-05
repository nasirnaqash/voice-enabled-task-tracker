export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type CreatedVia = 'manual' | 'voice';

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  position: number;
  createdVia: CreatedVia;
  originalVoiceInput: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  createdVia?: CreatedVia;
  originalVoiceInput?: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export interface UpdateTaskPositionInput {
  status: TaskStatus;
  position: number;
}

export interface ParsedVoiceInput {
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: Date | null;
  status: TaskStatus;
  originalTranscript: string;
}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  dueBefore?: string;
  dueAfter?: string;
  search?: string;
}
