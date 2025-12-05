import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { ViewMode, Task, ParsedVoiceInput } from '../types';

interface UIState {
  viewMode: ViewMode;
  isTaskFormOpen: boolean;
  isVoiceModalOpen: boolean;
  editingTask: Task | null;
  voicePreview: ParsedVoiceInput | null;
  toastMessage: string | null;
  toastType: 'success' | 'error' | 'info' | null;
}

const initialState: UIState = {
  viewMode: 'board',
  isTaskFormOpen: false,
  isVoiceModalOpen: false,
  editingTask: null,
  voicePreview: null,
  toastMessage: null,
  toastType: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setViewMode: (state, action: PayloadAction<ViewMode>) => {
      state.viewMode = action.payload;
    },
    openTaskForm: (state, action: PayloadAction<Task | null>) => {
      state.isTaskFormOpen = true;
      state.editingTask = action.payload;
    },
    closeTaskForm: (state) => {
      state.isTaskFormOpen = false;
      state.editingTask = null;
    },
    openVoiceModal: (state) => {
      state.isVoiceModalOpen = true;
    },
    closeVoiceModal: (state) => {
      state.isVoiceModalOpen = false;
      state.voicePreview = null;
    },
    setVoicePreview: (state, action: PayloadAction<ParsedVoiceInput | null>) => {
      state.voicePreview = action.payload;
    },
    showToast: (state, action: PayloadAction<{ message: string; type: 'success' | 'error' | 'info' }>) => {
      state.toastMessage = action.payload.message;
      state.toastType = action.payload.type;
    },
    hideToast: (state) => {
      state.toastMessage = null;
      state.toastType = null;
    },
  },
});

export const {
  setViewMode,
  openTaskForm,
  closeTaskForm,
  openVoiceModal,
  closeVoiceModal,
  setVoicePreview,
  showToast,
  hideToast,
} = uiSlice.actions;

export default uiSlice.reducer;
