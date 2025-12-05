import axios from 'axios';
import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  UpdateTaskPositionInput,
  ParsedVoiceInput,
  TaskFilters,
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const tasksApi = {
  getAll: async (filters?: TaskFilters): Promise<Task[]> => {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.priority) params.append('priority', filters.priority);
    if (filters?.dueBefore) params.append('due_before', filters.dueBefore);
    if (filters?.dueAfter) params.append('due_after', filters.dueAfter);
    if (filters?.search) params.append('search', filters.search);

    const response = await api.get<Task[]>(`/tasks?${params.toString()}`);
    return response.data;
  },

  getById: async (id: string): Promise<Task> => {
    const response = await api.get<Task>(`/tasks/${id}`);
    return response.data;
  },

  create: async (data: CreateTaskInput): Promise<Task> => {
    const response = await api.post<Task>('/tasks', data);
    return response.data;
  },

  update: async (id: string, data: UpdateTaskInput): Promise<Task> => {
    const response = await api.put<Task>(`/tasks/${id}`, data);
    return response.data;
  },

  updatePosition: async (id: string, data: UpdateTaskPositionInput): Promise<Task> => {
    const response = await api.patch<Task>(`/tasks/${id}/position`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/tasks/${id}`);
  },

  parseVoice: async (transcript: string): Promise<ParsedVoiceInput> => {
    const response = await api.post<ParsedVoiceInput>('/tasks/parse-voice', { transcript });
    return response.data;
  },
};

export default api;
