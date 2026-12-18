# Nexus API Documentation

Base URL: `http://localhost:5000/api` (configured via `VITE_API_URL` on the client).

## Conventions

- **Authentication**: Protected endpoints require `Authorization: Bearer <token>`.
- **Success Envelope**:
  ```json
  { "success": true, "data": {}, "message": "Optional message" }
  ```
- **Error Envelope**:
  ```json
  {
    "success": false,
    "error": {
      "message": "Human-readable error message",
      "details": [{ "path": "field", "message": "Validation issue" }]
    }
  }
  ```

---

## Health

### `GET /api/health`
Public endpoint reporting API and MongoDB connection state.
- **200 OK**: `{ success: true, data: { status: "ok", database: "connected" | "disconnected", timestamp } }`

---

## Authentication (`/api/auth`)

### `POST /api/auth/register`
Public. Creates a new user account and returns a signed JWT.
- **Body**: `{ name (2-80), email, password (8-128) }`
- **201 Created**: `{ token, user: { id, name, email } }`
- **Errors**: `400` validation error, `409` duplicate email.

### `POST /api/auth/login`
Public. Verifies credentials and returns a signed JWT.
- **Body**: `{ email, password }`
- **200 OK**: `{ token, user: { id, name, email } }`
- **Errors**: `400` validation error, `401` invalid email or password.

---

## Users (`/api/users`) — Protected

### `GET /api/users/me`
Returns the authenticated user (`{ id, name, email }`).

### `PATCH /api/users/me`
Updates profile fields (`name` 2-80 chars).
- **Body**: `{ name }`
- **200 OK**: Updated `{ id, name, email }`.

---

## Workspaces (`/api/workspaces`) — Protected

### `GET /api/workspaces`
Lists all workspaces where the authenticated user is a member, sorted by `updatedAt` descending.

### `POST /api/workspaces`
Creates a workspace with the creator as `owner` in `members`.
- **Body**: `{ name (2-100), description? (max 2000) }`
- **201 Created**: Workspace document.

### `GET /api/workspaces/:id`
Returns workspace details with populated `owner` and `members.user` (`name`, `email`). Requires membership (`404` if not a member).

### `PATCH /api/workspaces/:id`
Updates workspace `name` and/or `description`. Requires `owner` or `admin` role (`403` otherwise).

### `DELETE /api/workspaces/:id`
Deletes the workspace and cascades deletion to its `Project`, `Document`, `Task`, and `Activity` records. Requires `owner` role (`403` otherwise).

### `POST /api/workspaces/:id/members`
Adds an existing user by email to `members`. Requires `owner` or `admin`; only `owner` can assign `"admin"` role.
- **Body**: `{ email, role?: "member" | "admin" }`
- **201 Created**: `{ id, name, email, role }`.
- **Errors**: `403` insufficient role, `404` user email not found, `409` already a member.

### `DELETE /api/workspaces/:id/members/:userId`
Removes a member from the workspace. Requires `owner` or `admin`; owner cannot be removed (`400`); only `owner` can remove an `admin` (`403`).

---

## Projects (`/api/projects`) — Protected

### `GET /api/projects`
Lists projects across the user's workspaces.
- **Query**: `workspaceId?` (24-char ObjectId), `status?` (`Planning | Active | On Hold | Completed`), `q?` (search string).

### `POST /api/projects`
Creates a project in a workspace where the user is a member.
- **Body**: `{ name (2-120), description? (max 3000), status?, workspaceId }`
- **201 Created**: Project document.

### `GET /api/projects/:id`
Returns a project if the user belongs to its workspace (`404` otherwise).

### `PATCH /api/projects/:id`
Updates `name`, `description`, or `status`. Requires project `owner` or workspace `owner`/`admin` (`403` otherwise).

### `DELETE /api/projects/:id`
Deletes a project and clears `project: null` on linked documents and tasks (preserving them in the workspace). Requires project `owner` or workspace `owner`/`admin`.

---

## Knowledge Documents (`/api/documents`) — Protected

### `GET /api/documents`
Lists documents across the user's workspaces.
- **Query**: `workspaceId?`, `projectId?`, `category?` (`General | Engineering | Product | Meeting notes | Research | Process`), `q?` (matches `title`, `content`, or `tags`).

### `POST /api/documents`
Creates a Markdown knowledge document. Validates that optional `projectId` belongs to `workspaceId`.
- **Body**: `{ title (2-180), content? (max 100000), category?, tags? (max 20 strings), workspaceId, projectId? }`

### `GET /api/documents/:id`
Returns document details if user belongs to the workspace.

### `PATCH /api/documents/:id`
Updates `title`, `content`, `category`, `tags`, and/or `projectId` (validating workspace match when `projectId` is provided).

### `DELETE /api/documents/:id`
Deletes the document and logs activity.

---

## Tasks (`/api/tasks`) — Protected

### `GET /api/tasks`
Lists tasks across the user's workspaces, sorted by `dueDate` ascending then `updatedAt` descending.
- **Query**: `workspaceId?`, `projectId?`, `status?` (`To Do | In Progress | Review | Completed`), `priority?` (`Low | Medium | High | Critical`), `assigneeId?` (`"me"` or ObjectId), `q?` (matches `title` or `description`).

### `POST /api/tasks`
Creates a task. Validates that optional `projectId` belongs to `workspaceId` and optional `assigneeId` is a member of `workspaceId`.
- **Body**: `{ title (2-180), description? (max 5000), status?, priority?, dueDate? (ISO datetime or YYYY-MM-DD or null), workspaceId, projectId?, assigneeId? }`

### `GET /api/tasks/:id`
Returns task details if user belongs to the workspace.

### `PATCH /api/tasks/:id`
Updates any subset of `title`, `description`, `status`, `priority`, `dueDate`, `projectId`, `assigneeId` (validating references).

### `DELETE /api/tasks/:id`
Deletes the task and logs activity.

---

## Dashboard (`/api/dashboard`) — Protected

### `GET /api/dashboard`
Aggregates backend data across all workspaces the user belongs to:
- `counts`: `{ workspaces, projects, documents, tasks, completedTasks, pendingTasks, overdueTasks }`
- `charts.taskStatus`: Array of `{ name, value }` for `To Do`, `In Progress`, `Review`, `Completed`
- `recentActivity`: Up to 8 most recent workspace activity entries
- `upcomingDeadlines`: Up to 6 incomplete tasks due within the next 14 days

---

## AI Assistant (`/api/ai`) — Protected

### `POST /api/ai`
Runs a Gemini-backed action against supplied text or a workspace knowledge document. Never auto-saves generated tasks.
- **Body**: `{ action: "summarize" | "key-points" | "action-items" | "generate-tasks" | "question", workspaceId, projectId?, documentId?, question?, content? }`
- **200 OK**: `{ action, result, model, sourceDocumentId, workspaceId, projectId }`
  - `summarize` -> `{ summary }`
  - `key-points` -> `{ keyPoints: string[] }`
  - `action-items` -> `{ actionItems: string[] }`
  - `generate-tasks` -> `{ tasks: [{ title, description, priority, dueDate }] }`
  - `question` -> `{ answer }`
- **Errors**: `400` missing context/question or mismatched project, `404` workspace/document not found or access denied, `429` Gemini rate limit, `502` upstream/malformed Gemini output, `503` missing `GEMINI_API_KEY`.
