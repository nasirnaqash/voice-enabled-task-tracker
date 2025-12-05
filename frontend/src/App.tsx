import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { store } from "./store";
import { Layout } from "./components/Layout/Layout";
import { TaskBoard } from "./components/TaskBoard/TaskBoard";
import { TaskList } from "./components/TaskList/TaskList";
import { TaskForm } from "./components/TaskForm/TaskForm";
import { FilterBar } from "./components/FilterBar/FilterBar";
import { Toast } from "./components/ui/Toast";
import { ConfirmDialog } from "./components/ui/ConfirmDialog";
import { useAppDispatch, useAppSelector } from "./hooks/useAppDispatch";
import { fetchTasks, deleteTask } from "./store/tasksSlice";
import { showToast } from "./store/uiSlice";
import { Loader2 } from "lucide-react";

function AppContent() {
  const dispatch = useAppDispatch();
  const { items: tasks, loading, error } = useAppSelector((state) => state.tasks);
  const viewMode = useAppSelector((state) => state.ui.viewMode);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    dispatch(fetchTasks({}));
  }, [dispatch]);

  const handleDeleteClick = (id: string) => {
    setDeleteId(id);
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      await dispatch(deleteTask(deleteId)).unwrap();
      dispatch(showToast({ message: "Task deleted", type: "success" }));
    } catch {
      dispatch(showToast({ message: "Failed to delete task", type: "error" }));
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  if (loading && tasks.length === 0) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-destructive mb-4">{error}</p>
          <button
            onClick={() => dispatch(fetchTasks({}))}
            className="text-primary hover:underline"
          >
            Try again
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <FilterBar />

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="text-6xl mb-4">📝</div>
          <h2 className="text-xl font-semibold mb-2">No tasks yet</h2>
          <p className="text-muted-foreground mb-4">
            Create your first task using the "Add Task" button or try voice input!
          </p>
        </div>
      ) : viewMode === "board" ? (
        <TaskBoard onDeleteTask={handleDeleteClick} />
      ) : (
        <TaskList onDeleteTask={handleDeleteClick} />
      )}

      <TaskForm />
      <Toast />

      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Delete Task"
        description="Are you sure you want to delete this task? This action cannot be undone."
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        variant="destructive"
      />
    </Layout>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;
