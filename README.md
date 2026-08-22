# TaskFlow — Smart Task Manager

A full-stack Task Management Application built with Node.js, Express, SQLite, and a premium glassmorphism UI.

## Features

- **Create, Read, Update, Delete** tasks with a beautiful modal interface
- **Mark tasks complete** with animated checkboxes
- **Priority levels** — Low (green), Medium (yellow), High (red)
- **Status tracking** — Pending, In Progress, Completed
- **Due dates** with overdue detection
- **Search & filter** by status, priority, and text
- **Live stats dashboard** with animated counters
- **Toast notifications** for all actions
- **Responsive design** — works on desktop, tablet, and mobile
- **Keyboard shortcuts** — `Ctrl+N` to create, `Esc` to close modals
- **Persistent storage** — SQLite database survives server restarts

## Tech Stack

| Layer      | Technology       |
|------------|-----------------|
| Frontend   | HTML, CSS, Vanilla JS |
| Backend    | Node.js + Express.js  |
| Database   | SQLite (better-sqlite3) |

## Getting Started

### Prerequisites

- **Node.js** v18+ installed

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start

# 3. Open in browser
# http://localhost:3000
```

### Development Mode (auto-reload)

```bash
npm run dev
```

## API Endpoints

| Method  | Endpoint                  | Description              |
|---------|--------------------------|--------------------------|
| GET     | `/api/tasks`             | List all tasks (filterable) |
| GET     | `/api/tasks/stats`       | Get task count statistics |
| GET     | `/api/tasks/:id`         | Get a single task        |
| POST    | `/api/tasks`             | Create a new task        |
| PUT     | `/api/tasks/:id`         | Update a task            |
| PATCH   | `/api/tasks/:id/complete`| Mark task as completed   |
| DELETE  | `/api/tasks/:id`         | Delete a task            |

### Query Parameters (GET /api/tasks)

- `status` — Filter by status: `pending`, `in-progress`, `completed`
- `priority` — Filter by priority: `low`, `medium`, `high`
- `search` — Search in title and description

### Request Body (POST / PUT)

```json
{
  "title": "Task title (required)",
  "description": "Task description",
  "priority": "low | medium | high",
  "status": "pending | in-progress | completed",
  "due_date": "2025-12-31"
}
```

## Project Structure

```
├── server/
│   ├── index.js           # Express server
│   ├── db.js              # SQLite database
│   ├── routes/
│   │   └── tasks.js       # REST API routes
│   └── tasks.db           # Database file (auto-created)
├── public/
│   ├── index.html         # SPA page
│   ├── css/style.css      # Design system
│   └── js/app.js          # Frontend logic
├── package.json
└── README.md
```

## License

MIT
