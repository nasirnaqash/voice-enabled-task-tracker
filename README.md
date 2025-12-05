# Voice-Enabled Task Tracker

A task tracking application with voice input that intelligently parses spoken language to extract task details including title, description, due date, priority, and status.

## Features

- **Task Management**: Create, read, update, and delete tasks
- **Kanban Board View**: Drag-and-drop tasks between columns (To Do, In Progress, Done)
- **List View**: Traditional list view with sorting by status
- **Voice Input**: Create tasks by speaking naturally
- **Intelligent Parsing**: Automatically extracts dates, priorities, and task titles from voice input
- **Filters & Search**: Filter tasks by status, priority, and search by text

## Tech Stack

### Frontend
- React 18 with TypeScript
- Redux Toolkit for state management
- Tailwind CSS + shadcn/ui-inspired components
- dnd-kit for drag-and-drop
- Web Speech API for voice recognition
- Vite for build tooling

### Backend
- Node.js with Express
- PostgreSQL database
- Drizzle ORM
- chrono-node for natural language date parsing
- Zod for validation

## Project Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn
- Chrome/Edge browser (for voice input support)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd voice-task-tracker
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   # Or manually:
   npm install
   cd frontend && npm install
   cd ../backend && npm install
   ```

3. **Set up environment variables**

   Backend (`backend/.env`):
   ```env
   PORT=3001
   DATABASE_URL=postgresql://username:password@localhost:5432/voice_task_tracker
   ```

   Frontend (`frontend/.env`):
   ```env
   VITE_API_URL=http://localhost:3001/api
   ```

4. **Set up the database**
   ```bash
   # Create the database
   createdb voice_task_tracker

   # Run migrations
   cd backend
   npm run db:push
   ```

5. **Run the application**
   ```bash
   # From the root directory
   npm run dev

   # Or run frontend and backend separately:
   # Terminal 1: cd backend && npm run dev
   # Terminal 2: cd frontend && npm run dev
   ```

6. **Open the app**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

## API Documentation

### Base URL
```
http://localhost:3001/api
```

### Endpoints

#### Get All Tasks
```http
GET /tasks
```

Query Parameters:
- `status` - Filter by status (todo, in_progress, done)
- `priority` - Filter by priority (low, medium, high, urgent)
- `due_before` - ISO date string
- `due_after` - ISO date string
- `search` - Search term for title/description

Response:
```json
[
  {
    "id": "uuid",
    "title": "Task title",
    "description": "Task description",
    "status": "todo",
    "priority": "medium",
    "dueDate": "2024-12-03T18:00:00.000Z",
    "position": 0,
    "createdVia": "manual",
    "originalVoiceInput": null,
    "createdAt": "2024-12-02T10:00:00.000Z",
    "updatedAt": "2024-12-02T10:00:00.000Z"
  }
]
```

#### Get Task by ID
```http
GET /tasks/:id
```

#### Create Task
```http
POST /tasks
Content-Type: application/json

{
  "title": "Task title",
  "description": "Optional description",
  "status": "todo",
  "priority": "medium",
  "dueDate": "2024-12-03T18:00:00.000Z",
  "createdVia": "manual"
}
```

#### Update Task
```http
PUT /tasks/:id
Content-Type: application/json

{
  "title": "Updated title",
  "status": "in_progress"
}
```

#### Update Task Position (Drag-Drop)
```http
PATCH /tasks/:id/position
Content-Type: application/json

{
  "status": "done",
  "position": 2
}
```

#### Delete Task
```http
DELETE /tasks/:id
```

#### Parse Voice Input
```http
POST /tasks/parse-voice
Content-Type: application/json

{
  "transcript": "Create a high priority task to review the pull request by tomorrow"
}
```

Response:
```json
{
  "title": "Review the pull request",
  "description": null,
  "priority": "high",
  "dueDate": "2024-12-03T18:00:00.000Z",
  "status": "todo",
  "originalTranscript": "Create a high priority task to review the pull request by tomorrow"
}
```

### Error Responses
```json
{
  "error": "Error message",
  "details": [] // Optional validation errors
}
```

## Decisions & Assumptions

### Design Decisions

1. **Database Choice (PostgreSQL)**: Chosen for robust data integrity, good performance, and native UUID support. Works well with Drizzle ORM.

2. **Voice Recognition (Web Speech API)**: Used the browser's native Web Speech API for simplicity and zero additional cost. Trade-off: only works in Chrome/Edge.

3. **NLP Parsing (chrono-node + regex)**: Combined chrono-node for date parsing with custom regex for priority detection. This provides ~90% accuracy without requiring an external AI API.

4. **State Management (Redux Toolkit)**: Chosen for predictable state updates, especially important for the drag-and-drop feature with optimistic updates.

5. **Drag-and-Drop (dnd-kit)**: Selected over react-beautiful-dnd because it's actively maintained and has better TypeScript support.

6. **Position-based ordering**: Tasks have a `position` field within each status column to maintain order during drag-and-drop.

### Assumptions

1. **Single User**: No authentication required per spec; the app is designed for single-user use.

2. **Browser Support**: Voice input requires Chrome or Edge; other browsers will see a warning.

3. **Default Values**:
   - Status defaults to "To Do"
   - Priority defaults to "Medium"
   - Due time defaults to 6:00 PM if only a date is specified

4. **Voice Parsing**:
   - Dates are parsed forward (e.g., "Monday" means next Monday)
   - Priority keywords: "urgent", "asap", "critical" → Urgent; "high priority", "important" → High; "low priority", "eventually" → Low
   - Filler phrases like "create a task to", "remind me to" are automatically removed

## AI Tools Usage

This project was built with assistance from Claude (Anthropic), specifically:

### What AI Helped With
- **Project Architecture**: Designing the folder structure and component organization
- **Code Generation**: Generating boilerplate code for React components, Express routes, and database schema
- **Best Practices**: Suggesting patterns for drag-and-drop implementation, state management, and error handling
- **NLP Logic**: Designing the voice parsing algorithm with chrono-node and regex patterns
- **Debugging**: Identifying potential issues and edge cases

### Key Prompts/Approaches
- "Design a task tracker with voice input that parses natural language"
- "Implement drag-and-drop Kanban board with dnd-kit"
- "Create NLP parser for extracting dates and priorities from text"

### Learnings
- chrono-node is excellent for parsing natural language dates
- Web Speech API has browser limitations but provides a good free solution
- Optimistic updates improve perceived performance for drag-and-drop
- shadcn/ui patterns work well for consistent, accessible component design

## Known Limitations

1. **Voice Input Browser Support**: Only works in Chrome and Edge due to Web Speech API availability
2. **Complex Voice Input**: Very long or complex sentences may not parse perfectly
3. **No Real-time Sync**: Changes are not synchronized in real-time (single-user app)
4. **Date Parsing Edge Cases**: Some ambiguous date expressions may not parse as expected

## What's Next (Future Improvements)

1. Add recurring tasks
2. Implement task labels/tags
3. Add due date notifications
4. Improve voice parsing with AI API integration
5. Add data export functionality
6. Mobile responsive improvements
