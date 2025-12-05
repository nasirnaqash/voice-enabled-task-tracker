import { Plus, CheckSquare } from "lucide-react";
import { Button } from "../ui/Button";
import { VoiceInputButton } from "../VoiceInput/VoiceInput";
import { useAppDispatch } from "../../hooks/useAppDispatch";
import { openTaskForm } from "../../store/uiSlice";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const dispatch = useAppDispatch();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">Voice Task Tracker</h1>
          </div>

          <div className="flex items-center gap-2">
            <VoiceInputButton />
            <Button onClick={() => dispatch(openTaskForm(null))}>
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-6">{children}</main>

      {/* Footer */}
      <footer className="border-t py-4 mt-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          Voice-Enabled Task Tracker | Use the microphone button to create tasks with your voice
        </div>
      </footer>
    </div>
  );
}
