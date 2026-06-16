# Taskr — Todo App

A full-stack Todo application built with **Node.js / Express** backend and **SQLite** database (via sql.js).

## Features

- ✅ Create, read, update, delete tasks
- 🎯 Priority levels: Low / Medium / High
- 🔍 Search and filter (all / active / completed)
- 💾 Persistent SQLite database
- 📱 Responsive design

## Stack

| Layer | Tech |
|-------|------|
| Backend | Node.js + Express |
| Database | SQLite (sql.js — pure JS) |
| Frontend | Vanilla HTML/CSS/JS |

## Getting Started

```bash
# Install dependencies
npm install

# Start the server
npm start

# Development mode (auto-restart)
npm run dev
```

Then open http://localhost:3000

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/todos` | List todos (supports `?filter=active&priority=high&search=keyword`) |
| GET | `/api/todos/:id` | Get single todo |
| POST | `/api/todos` | Create todo |
| PUT | `/api/todos/:id` | Update todo |
| PATCH | `/api/todos/:id/toggle` | Toggle complete |
| DELETE | `/api/todos/:id` | Delete todo |
| DELETE | `/api/todos` | Clear all completed |
| GET | `/api/stats` | Get counts |
| GET | `/api/health` | Health check |

## Project Structure

```
todo-app/
├── backend/
│   ├── server.js          # Express app entry point
│   ├── db.js              # SQLite database setup
│   └── routes/
│       └── todos.js       # Todo CRUD routes
├── frontend/
│   └── public/
│       └── index.html     # Single-page frontend
├── data/                  # SQLite DB file (auto-created, gitignored)
├── package.json
├── .gitignore
└── README.md
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | Server port |
