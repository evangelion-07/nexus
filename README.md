# Nexus

Nexus is a full-stack MERN workspace application that brings team workspaces, projects, Markdown knowledge documents, task boards, live dashboard analytics, and Gemini-assisted workflows together in one place.

## Features

- **Authentication & Profile**: Registration, login, logout, `bcryptjs` password hashing, JWT Bearer authentication, protected frontend routes, and user profile management (`/api/auth/*`, `/api/users/me`).
- **Workspaces & Role-Based Access**: Shared team workspaces with `owner`, `admin`, and `member` roles enforced on the server, member invitations by email, member removal, and cascade cleanup on workspace deletion.
- **Projects**: Workspace-scoped project CRUD (`Planning`, `Active`, `On Hold`, `Completed`), search/filtering, and project detail pages linking related documents and tasks.
- **Knowledge Library**: Markdown documents with live preview, word count, categories (`General`, `Engineering`, `Product`, `Meeting notes`, `Research`, `Process`), comma-separated tags, project linking, and search across titles, content, and tags.
- **Task Management**: Task CRUD with workspace member assignment, due dates, four priorities (`Low`, `Medium`, `High`, `Critical`), four statuses (`To Do`, `In Progress`, `Review`, `Completed`), filters, Kanban view with drag-and-drop + status dropdowns, and List view.
- **AI Assistant (Gemini)**: Server-proxied Gemini integration supporting `summarize`, `key-points`, `action-items`, `generate-tasks`, and document-context `question` Q&A. Provider outputs are validated with Zod, and generated task drafts require explicit user review and approval before being saved as tasks.
- **Backend-Driven Dashboard**: Live counts (`workspaces`, `projects`, `documents`, `tasks`, `completedTasks`, `pendingTasks`, `overdueTasks`), task-status donut chart, recent workspace activity feed, and upcoming 14-day deadlines.

## Tech Stack

- **Frontend**: React 19, Vite 8, React Router 7, Axios, Lucide React, `react-markdown`, Recharts, Tailwind CSS v4 + custom CSS (`client/src/styles.css`).
- **Backend**: Node.js (ESM), Express 5, Mongoose 9, Zod 4, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `morgan`.
- **Testing & Tooling**: Vitest, Supertest, `mongodb-memory-server`, ESLint 10 (`@eslint/js`, `eslint-plugin-react-hooks`).

## Architecture & Docs

- [Architecture Overview](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [CodeZero Usage Log](docs/CODEZERO_USAGE.md)
- [Development Log](docs/DEVELOPMENT_LOG.md)

## Data Model Summary

MongoDB collections managed via Mongoose (`nexus/server/src/models/`):
- `User` (`name`, `email`, `passwordHash`)
- `Workspace` (`name`, `description`, `owner`, `members[{ user, role, addedAt }]`)
- `Project` (`name`, `description`, `status`, `workspace`, `owner`)
- `Document` (`title`, `category`, `content`, `tags`, `workspace`, `project`, `createdBy`, `updatedBy`)
- `Task` (`title`, `description`, `status`, `priority`, `dueDate`, `workspace`, `project`, `assignee`, `createdBy`)
- `Activity` (`workspace`, `actor`, `action`, `entityType`, `entityId`, `label`)

## API Overview

- `GET /api/health` — API & MongoDB health check
- `POST /api/auth/register`, `POST /api/auth/login` — Authentication
- `GET /api/users/me`, `PATCH /api/users/me` — Current user profile
- `GET/POST /api/workspaces`, `GET/PATCH/DELETE /api/workspaces/:id`, `POST /api/workspaces/:id/members`, `DELETE /api/workspaces/:id/members/:userId`
- `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/:id`
- `GET/POST /api/documents`, `GET/PATCH/DELETE /api/documents/:id`
- `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/:id`
- `GET /api/dashboard` — Counts, status breakdown, recent activity, upcoming deadlines
- `POST /api/ai` — Gemini assistant (`summarize`, `key-points`, `action-items`, `generate-tasks`, `question`)

## Environment Setup

Copy the example files and configure local values (never commit `.env` files):

- **Server (`nexus/server/.env.example`)**:
  - `PORT` (default `5000`)
  - `NODE_ENV` (`development` / `production` / `test`)
  - `CLIENT_URL` (comma-separated allowed CORS origins, e.g. `http://localhost:5173`)
  - `MONGO_URI` (MongoDB connection string)
  - `JWT_SECRET` (long random signing secret)
  - `JWT_EXPIRES_IN` (e.g. `7d`)
  - `GEMINI_API_KEY` (server-side Gemini API key; required only for `/api/ai`)
  - `GEMINI_MODEL` (default `gemini-2.0-flash`)
- **Client (`nexus/client/.env.example`)**:
  - `VITE_API_URL` (API base URL, e.g. `http://localhost:5000/api`)

## Running & Testing

### Server (`nexus/server`)
```bash
cd nexus/server
npm install
npm run dev      # development server with nodemon
npm start        # production Node server
npm run lint     # ESLint across src/ and test/
npm test         # Vitest + Supertest integration suite (isolated MongoMemoryServer)
npm run smoke    # Isolated startup smoke test probing /api/health
```

### Client (`nexus/client`)
```bash
cd nexus/client
npm install
npm run dev      # Vite dev server on http://127.0.0.1:5173
npm run lint     # ESLint across src/
npm run build    # Production bundle in client/dist/
npm run preview  # Serve production bundle locally
```

## Capturing Screenshots

If adding screenshots for submission:
1. Start the server (`cd nexus/server && npm run dev`) and client (`cd nexus/client && npm run dev`).
2. Register an account, create a workspace, add a project, create a Markdown document, add tasks across statuses, and optionally run an AI action.
3. Capture screenshots locally (for example into `docs/screenshots/`) of the Dashboard, Workspace Detail, Knowledge Editor, Task Kanban/List board, and AI Assistant draft approval view before linking them here.

## AI Development & CodeZero Status

- **Automated Implementation & Verification**: Code audit, defect fixes, test expansion (18 passing server tests), client lint cleanup, and documentation were verified directly via CLI tooling and isolated MongoDB/HTTP checks.
- **CodeZero (`frigga.code0`) Status**: **Pending user completion in VS Code**. The CodeZero panel previously reported a Git environment error (`GIT_CONFIG_VALUE_0`), and GUI panel interactions cannot be automated from the CLI. See [docs/CODEZERO_USAGE.md](docs/CODEZERO_USAGE.md) for troubleshooting steps and starter prompts to complete 3–5 verified CodeZero activities.

## Known Limitations

- **Gemini Key Required for Live AI**: Without `GEMINI_API_KEY` configured in `server/.env`, `POST /api/ai` returns `503` (verified in tests with mocked fetch).
- **No Browser E2E Suite**: Automated tests cover the Express/Mongoose API (`vitest` + `supertest`), startup smoke, and an isolated server + preview HTTP probe; an interactive GUI browser walkthrough was not completed.
- **Git Root Placement**: Git is currently initialized in the parent `Frigga Cloud Project/` directory rather than inside `nexus/` (see GitHub publishing instructions before committing).
