import { useState, useEffect } from "react";
import { Mic, MicOff, Loader2, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { Badge } from "../ui/Badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/Dialog";
import { useVoiceInput } from "../../hooks/useVoiceInput";
import { useAppDispatch, useAppSelector } from "../../hooks/useAppDispatch";
import { createTask } from "../../store/tasksSlice";
import {
  closeVoiceModal,
  setVoicePreview,
  showToast,
  openVoiceModal,
} from "../../store/uiSlice";
import { tasksApi } from "../../services/api";
import type { TaskStatus, TaskPriority, ParsedVoiceInput } from "../../types";

const statusOptions = [
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "done", label: "Done" },
];

const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

const priorityVariantMap: Record<TaskPriority, "low" | "medium" | "high" | "urgent"> = {
  low: "low",
  medium: "medium",
  high: "high",
  urgent: "urgent",
};

export function VoiceInputButton() {
  const dispatch = useAppDispatch();
  const {
    isRecording,
    isSupported,
    transcript,
    interimTranscript,
    error,
    startRecording,
    stopRecording,
    resetTranscript,
  } = useVoiceInput();

  const [isParsing, setIsParsing] = useState(false);

  const handleClick = () => {
    if (!isSupported) {
      dispatch(
        showToast({
          message: "Voice input is not supported in this browser. Please use Chrome or Edge.",
          type: "error",
        })
      );
      return;
    }

    if (isRecording) {
      stopRecording();
    } else {
      resetTranscript();
      startRecording();
      dispatch(openVoiceModal());
    }
  };

  // Parse transcript when recording stops
  useEffect(() => {
    const parseTranscript = async () => {
      if (!isRecording && transcript.trim()) {
        setIsParsing(true);
        try {
          const parsed = await tasksApi.parseVoice(transcript);
          dispatch(setVoicePreview(parsed));
        } catch {
          dispatch(
            showToast({
              message: "Failed to parse voice input",
              type: "error",
            })
          );
        } finally {
          setIsParsing(false);
        }
      }
    };

    parseTranscript();
  }, [isRecording, transcript, dispatch]);

  return (
    <>
      <Button
        variant={isRecording ? "destructive" : "default"}
        size="icon"
        onClick={handleClick}
        className="relative"
        title={isRecording ? "Stop recording" : "Start voice input"}
      >
        {isRecording ? (
          <>
            <MicOff className="h-4 w-4" />
            <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full animate-pulse" />
          </>
        ) : (
          <Mic className="h-4 w-4" />
        )}
      </Button>

      <VoicePreviewModal
        isRecording={isRecording}
        isParsing={isParsing}
        transcript={transcript}
        interimTranscript={interimTranscript}
        error={error}
        onStopRecording={stopRecording}
      />
    </>
  );
}

interface VoicePreviewModalProps {
  isRecording: boolean;
  isParsing: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  onStopRecording: () => void;
}

function VoicePreviewModal({
  isRecording,
  isParsing,
  transcript,
  interimTranscript,
  error,
  onStopRecording,
}: VoicePreviewModalProps) {
  const dispatch = useAppDispatch();
  const { isVoiceModalOpen, voicePreview } = useAppSelector((state) => state.ui);

  const [editedTitle, setEditedTitle] = useState("");
  const [editedDescription, setEditedDescription] = useState("");
  const [editedStatus, setEditedStatus] = useState<TaskStatus>("todo");
  const [editedPriority, setEditedPriority] = useState<TaskPriority>("medium");
  const [editedDueDate, setEditedDueDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update form when voicePreview changes
  useEffect(() => {
    if (voicePreview) {
      setEditedTitle(voicePreview.title);
      setEditedDescription(voicePreview.description || "");
      setEditedStatus(voicePreview.status);
      setEditedPriority(voicePreview.priority);
      setEditedDueDate(
        voicePreview.dueDate
          ? format(new Date(voicePreview.dueDate), "yyyy-MM-dd'T'HH:mm")
          : ""
      );
    }
  }, [voicePreview]);

  const handleClose = () => {
    dispatch(closeVoiceModal());
    dispatch(setVoicePreview(null));
  };

  const handleSubmit = async () => {
    if (!editedTitle.trim()) {
      dispatch(showToast({ message: "Title is required", type: "error" }));
      return;
    }

    setIsSubmitting(true);

    try {
      await dispatch(
        createTask({
          title: editedTitle.trim(),
          description: editedDescription.trim() || undefined,
          status: editedStatus,
          priority: editedPriority,
          dueDate: editedDueDate || null,
          createdVia: "voice",
          originalVoiceInput: voicePreview?.originalTranscript,
        })
      ).unwrap();
      dispatch(showToast({ message: "Task created from voice", type: "success" }));
      handleClose();
    } catch {
      dispatch(showToast({ message: "Failed to create task", type: "error" }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isVoiceModalOpen} onOpenChange={handleClose}>
      <DialogContent onClose={handleClose} className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isRecording
              ? "Recording..."
              : isParsing
              ? "Parsing voice input..."
              : voicePreview
              ? "Review Task"
              : "Voice Input"}
          </DialogTitle>
          {!voicePreview && (
            <DialogDescription>
              {isRecording
                ? "Speak your task clearly. Click the button below to stop recording."
                : "Processing your voice input..."}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="mt-4 space-y-4">
          {/* Recording state */}
          {isRecording && (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 py-8">
                <div className="relative">
                  <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
                    <Mic className="h-8 w-8 text-red-500" />
                  </div>
                  <span className="absolute inset-0 rounded-full bg-red-200 animate-ping opacity-50" />
                </div>
              </div>

              {(transcript || interimTranscript) && (
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm">
                    {transcript}
                    <span className="text-muted-foreground">{interimTranscript}</span>
                  </p>
                </div>
              )}

              <Button
                variant="destructive"
                className="w-full"
                onClick={onStopRecording}
              >
                <MicOff className="h-4 w-4 mr-2" />
                Stop Recording
              </Button>
            </div>
          )}

          {/* Parsing state */}
          {!isRecording && isParsing && (
            <div className="flex flex-col items-center justify-center py-8 gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Analyzing your voice input...</p>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-lg">
              <AlertCircle className="h-5 w-5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Preview state */}
          {!isRecording && !isParsing && voicePreview && (
            <div className="space-y-4">
              {/* Original transcript */}
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Original transcript:</p>
                <p className="text-sm italic">"{voicePreview.originalTranscript}"</p>
              </div>

              {/* Editable form */}
              <div className="space-y-3">
                <div className="space-y-2">
                  <label htmlFor="voice-title" className="text-sm font-medium">
                    Title
                  </label>
                  <Input
                    id="voice-title"
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="voice-description" className="text-sm font-medium">
                    Description
                  </label>
                  <Textarea
                    id="voice-description"
                    value={editedDescription}
                    onChange={(e) => setEditedDescription(e.target.value)}
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label htmlFor="voice-status" className="text-sm font-medium">
                      Status
                    </label>
                    <Select
                      id="voice-status"
                      value={editedStatus}
                      onChange={(e) => setEditedStatus(e.target.value as TaskStatus)}
                      options={statusOptions}
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="voice-priority" className="text-sm font-medium flex items-center gap-2">
                      Priority
                      <Badge variant={priorityVariantMap[editedPriority]} className="text-[10px]">
                        detected
                      </Badge>
                    </label>
                    <Select
                      id="voice-priority"
                      value={editedPriority}
                      onChange={(e) => setEditedPriority(e.target.value as TaskPriority)}
                      options={priorityOptions}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="voice-dueDate" className="text-sm font-medium flex items-center gap-2">
                    Due Date
                    {voicePreview.dueDate && (
                      <Badge variant="secondary" className="text-[10px]">
                        detected
                      </Badge>
                    )}
                  </label>
                  <Input
                    id="voice-dueDate"
                    type="datetime-local"
                    value={editedDueDate}
                    onChange={(e) => setEditedDueDate(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {!isRecording && !isParsing && voicePreview && (
          <DialogFooter className="gap-2 pt-4">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Task"}
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
