import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { tasksApi } from '../services/api';
import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
  UpdateTaskPositionInput,
  TaskFilters,
  TaskStatus,
} from '../types';

interface TasksState {
  items: Task[];
  loading: boolean;
  error: string | null;
  filters: TaskFilters;
}

const initialState: TasksState = {
  items: [],
  loading: false,
  error: null,
  filters: {},
};

export const fetchTasks = createAsyncThunk(
  'tasks/fetchAll',
  async (filters: TaskFilters | undefined, { rejectWithValue }) => {
    try {
      return await tasksApi.getAll(filters);
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to fetch tasks');
    }
  }
);

export const createTask = createAsyncThunk(
  'tasks/create',
  async (data: CreateTaskInput, { rejectWithValue }) => {
    try {
      return await tasksApi.create(data);
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to create task');
    }
  }
);

export const updateTask = createAsyncThunk(
  'tasks/update',
  async ({ id, data }: { id: string; data: UpdateTaskInput }, { rejectWithValue }) => {
    try {
      return await tasksApi.update(id, data);
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to update task');
    }
  }
);

export const updateTaskPosition = createAsyncThunk(
  'tasks/updatePosition',
  async ({ id, data }: { id: string; data: UpdateTaskPositionInput }, { rejectWithValue }) => {
    try {
      return await tasksApi.updatePosition(id, data);
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to update task position');
    }
  }
);

export const deleteTask = createAsyncThunk(
  'tasks/delete',
  async (id: string, { rejectWithValue }) => {
    try {
      await tasksApi.delete(id);
      return id;
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : 'Failed to delete task');
    }
  }
);

const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<TaskFilters>) => {
      state.filters = action.payload;
    },
    clearFilters: (state) => {
      state.filters = {};
    },
    clearError: (state) => {
      state.error = null;
    },
    optimisticMoveTask: (
      state,
      action: PayloadAction<{ taskId: string; newStatus: TaskStatus; newPosition: number }>
    ) => {
      const { taskId, newStatus, newPosition } = action.payload;
      const task = state.items.find((t) => t.id === taskId);
      if (task) {
        const oldStatus = task.status;
        const oldPosition = task.position;

        // Update positions of other tasks
        if (oldStatus === newStatus) {
          // Moving within the same column
          state.items.forEach((t) => {
            if (t.status === oldStatus && t.id !== taskId) {
              if (oldPosition < newPosition && t.position > oldPosition && t.position <= newPosition) {
                t.position--;
              } else if (oldPosition > newPosition && t.position >= newPosition && t.position < oldPosition) {
                t.position++;
              }
            }
          });
        } else {
          // Moving to a different column
          state.items.forEach((t) => {
            if (t.status === oldStatus && t.position > oldPosition) {
              t.position--;
            }
            if (t.status === newStatus && t.position >= newPosition) {
              t.position++;
            }
          });
        }

        // Update the moved task
        task.status = newStatus;
        task.position = newPosition;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch tasks
      .addCase(fetchTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create task
      .addCase(createTask.pending, (state) => {
        state.error = null;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(createTask.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Update task
      .addCase(updateTask.fulfilled, (state, action) => {
        const index = state.items.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateTask.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Update position
      .addCase(updateTaskPosition.fulfilled, (state, action) => {
        const index = state.items.findIndex((t) => t.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateTaskPosition.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Delete task
      .addCase(deleteTask.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t.id !== action.payload);
      })
      .addCase(deleteTask.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { setFilters, clearFilters, clearError, optimisticMoveTask } = tasksSlice.actions;
export default tasksSlice.reducer;
