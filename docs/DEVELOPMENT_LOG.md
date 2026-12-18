# Nexus Development Log

## Chronological Summary

### Phase 1: Foundation & Existing Implementation
- Built the decoupled MERN codebase under `nexus/` with an Express 5 + Mongoose backend (`nexus/server/`) and a React 19 + Vite frontend (`nexus/client/`).
- Implemented JWT authentication (`bcryptjs` password hashing, `authenticate` middleware, `/api/auth/register`, `/api/auth/login`, `/api/users/me`).
- Implemented workspace membership (`owner`, `admin`, `member`), project CRUD, Markdown knowledge documents with categories/tags/search, task management with Kanban/list views, a MongoDB-backed dashboard (`/api/dashboard`), and a Gemini-backed AI assistant (`/api/ai`) with draft review before saving tasks.
- Added Zod validators, route-level `React.lazy` code splitting, ESLint configs, `test/api.test.js`, and `test/startup-smoke.js`.

### Phase 2: Audit, Bug Fixes & Verification (Current Session)
1. **Repository & Secret Hygiene Audit**:
   - Confirmed Git resolves to the parent directory (`Frigga Cloud Project`, unborn `main` branch, no remotes) while all application code lives in `nexus/`.
   - Verified via `git check-ignore -v` that `nexus/server/.env`, `node_modules/`, and `client/dist/` are excluded from Git tracking.
2. **Backend Fixes**:
   - Fixed a syntax/parse error in `server/src/controllers/ai.controller.js` line 27 (unescaped apostrophe in single-quoted string) that blocked `npm run lint` and module loading.
   - Fixed `updateDocument` in `server/src/controllers/document.controller.js` so `projectId` in `PATCH /api/documents/:id` updates the Mongoose `project` field.
   - Added `workspaceMemberParams` validation on `DELETE /api/workspaces/:id/members/:userId` in `server/src/routes/workspace.routes.js` and updated `removeWorkspaceMember` in `server/src/controllers/workspace.controller.js` to unassign workspace tasks when a member is removed.
   - Consolidated dashboard task-status counts in `server/src/controllers/dashboard.controller.js` from 4 separate count queries into a single `Task.aggregate` query.
   - Updated `findByIdAndUpdate` options in `server/src/controllers/user.controller.js` from `{ new: true }` to `{ returnDocument: "after" }` to eliminate Mongoose deprecation warnings.
   - Added `config.mongodbMemoryServer.downloadDir` in `server/package.json` so `mongodb-memory-server` resolves its local binary cache inside `nexus/server` without walking up outside the workspace.
   - Expanded `server/test/api.test.js` from 14 to 18 integration tests covering profile updates, workspace/project RBAC and cascade behavior, document `projectId` updates & category filtering, task deletion & `assigneeId=me` filtering, dashboard metrics/isolation, document-context Q&A, and Gemini 429/502 error handling.
3. **Frontend Fixes**:
   - Imported missing `Plus` icon in `client/src/pages/ProjectDetailPage.jsx` and missing `CalendarDays` icon in `client/src/pages/AssistantPage.jsx` (both prevented runtime ReferenceErrors).
   - Resolved all 14 ESLint errors and 3 warnings across `ProjectForm.jsx`, `AssistantPage.jsx`, `DocumentEditorPage.jsx`, `DocumentsPage.jsx`, `ProjectDetailPage.jsx`, `TasksPage.jsx`, and `WorkspaceDetailPage.jsx` (React hook `set-state-in-effect` and `exhaustive-deps`, unused imports, and unnecessary regex escape).
   - Added a reusable `ConfirmModal` in `client/src/components/Feedback.jsx` replacing browser `window.confirm()` dialogs for deleting workspaces, members, projects, documents, and tasks.
   - Added HTML5 drag-and-drop between status columns on the Kanban board in `client/src/pages/TasksPage.jsx` and `client/src/styles.css` (with optimistic status update and `<select>` fallback).
   - Enforced role-based UI visibility in `WorkspaceDetailPage.jsx` (showing edit/invite controls to `owner`/`admin` and workspace deletion only to `owner`), deduplicated member filter options in `TasksPage.jsx`, and linked the sidebar workspace header in `AppShell.jsx` to `/workspaces`.
4. **Documentation & GitHub Readiness**:
   - Created `README.md` and `docs/` (`ARCHITECTURE.md`, `API_DOCUMENTATION.md`, `DATABASE_SCHEMA.md`, `TESTING_REPORT.md`, `CODEZERO_USAGE.md`, `DEVELOPMENT_LOG.md`).
   - Documented the pending CodeZero (`frigga.code0`) status and `GIT_CONFIG_VALUE_0` troubleshooting steps without fabricating activity.
