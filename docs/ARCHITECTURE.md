# Nexus Architecture

## Overview

Nexus is a full-stack MERN workspace application for collaborative team knowledge, project tracking, task execution, and Gemini-assisted document workflows. It uses a decoupled client-server architecture:

- **Frontend (`client/`)**: React 19 + Vite single-page application using React Router for client-side routing, Axios for API communication, Lucide icons, `react-markdown` for Markdown previewing, and Recharts for dashboard visualizations.
- **Backend (`server/`)**: Node.js + Express 5 REST API with Mongoose ODM for MongoDB persistence, Zod for request and AI-output validation, JWT (`jsonwebtoken`) for stateless authentication, and `bcryptjs` for password hashing.

## System Topology

```text
+---------------------------+        HTTPS / JSON (Bearer JWT)       +---------------------------+
|  React + Vite Client      | -------------------------------------> |  Express 5 REST API       |
|  (client/src)             | <------------------------------------- |  (server/src)             |
|                           |                                        |                           |
|  - AuthContext            |                                        |  - JWT auth middleware    |
|  - Protected Routes       |                                        |  - Zod validation         |
|  - Lazy Page Chunks       |                                        |  - Role/membership checks |
+---------------------------+                                        +-------------+-------------+
                                                                                   |
                                                      +----------------------------+----------------------------+
                                                      |                                                         |
                                                      v                                                         v
                                       +-----------------------------+                           +-----------------------------+
                                       |  MongoDB (Mongoose ODM)     |                           |  Google Gemini API          |
                                       |  Users, Workspaces,         |                           |  generateContent (server    |
                                       |  Projects, Documents,       |                           |  proxy via GEMINI_API_KEY)  |
                                       |  Tasks, Activities          |                           |                             |
                                       +-----------------------------+                           +-----------------------------+
```

## Backend Structure (`nexus/server/src`)

- `server.js`: Loads environment variables via `dotenv/config`, validates required secrets (`MONGO_URI`, `JWT_SECRET`), connects to MongoDB, and starts the HTTP server.
- `app.js`: Configures `helmet`, `cors` (origin list from `CLIENT_URL`), JSON body parsing (`1mb` limit), `morgan` logging, `/api/*` route mounts, `notFound`, and centralized `errorHandler`.
- `config/db.js`: Mongoose connection helper with a 10-second server selection timeout.
- `models/`: Mongoose schemas (`User`, `Workspace`, `Project`, `Document`, `Task`, `Activity`) with indexes on workspace, ownership/membership, text search, and task status/due dates.
- `middleware/`:
  - `auth.middleware.js`: Extracts Bearer token, verifies JWT signature and `sub` claim, loads the user (`name`, `email`) into `req.user`.
  - `validate.middleware.js`: Runs Zod schemas against `req.body` or `req.params`.
  - `error.middleware.js`: Normalizes `HttpError`, `ZodError` (`400`), Mongo duplicate key `11000` (`409`), Mongoose `ValidationError` / `CastError` (`400`), and unexpected errors (`500`) into `{ success: false, error: { message, details? } }`.
- `services/`:
  - `access.service.js`: Server-side workspace membership and role enforcement (`getMembership`, `requireWorkspaceRole`, `getUserWorkspaceIds`).
  - `activity.service.js`: Records workspace audit events into the `Activity` collection.
- `validators/` & `controllers/` & `routes/`: Separate modules per domain (`auth`, `user`, `workspace`, `project`, `document`, `task`, `dashboard`, `ai`, `health`).

## Frontend Structure (`nexus/client/src`)

- `main.jsx`: Mounts `BrowserRouter`, `AuthProvider`, and `App`.
- `App.jsx`: Uses `React.lazy` and `Suspense` for route-level code splitting across public (`AuthPage`) and protected (`DashboardPage`, `WorkspacePage`, `WorkspaceDetailPage`, `ProjectsPage`, `ProjectDetailPage`, `DocumentsPage`, `DocumentEditorPage`, `TasksPage`, `AssistantPage`, `ProfilePage`) views.
- `api.js`: Axios client configured with `VITE_API_URL`, automatic Bearer token injection from `localStorage` (`nexus-token`), and a `401` response interceptor that clears stale credentials and dispatches `nexus:unauthorized`.
- `context/AuthContext.jsx`: Manages session token, user profile state, `signIn`, `updateUser`, and `signOut`.
- `components/`: `AppShell` (sidebar, topbar, mobile nav), `Feedback` (`Loading`, `Notice`, `EmptyState`, `Modal`, `ConfirmModal`), `PageHeading`, `ProjectForm`.

## Security & Authorization Design

- **Password Storage**: Passwords are hashed with `bcryptjs` (cost factor `12`); `passwordHash` has `select: false` on the Mongoose schema.
- **Server-Side Access Control**: Every workspace, project, document, task, dashboard, and AI endpoint verifies workspace membership in MongoDB. Workspace deletion is restricted to `"owner"`; workspace updates and member management require `"owner"` or `"admin"` (only `"owner"` can add/remove admins); project updates/deletion require either the project's `owner` or a workspace `"owner"`/`"admin"`.
- **AI Isolation**: `GEMINI_API_KEY` stays strictly on the server. Workspace content is framed as untrusted reference material in the Gemini system instruction, Gemini responses are parsed and validated with Zod before reaching the client, and `generate-tasks` returns unpersisted drafts that require explicit user selection and approval in the UI before calling `POST /api/tasks`.
