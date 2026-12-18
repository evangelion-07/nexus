# Nexus Testing Report

All automated checks below were executed after the final source edits against an isolated `mongodb-memory-server` instance (cached `mongod-x64-win32-8.3.16.exe`) with mocked Gemini HTTP responses (`vi.spyOn(globalThis, "fetch")`). Production MongoDB and live Gemini credentials were not touched.

## Summary

| Component | Command | Result | Scope / Notes |
| --- | --- | --- | --- |
| Server Dependencies | `npm install` (in `nexus/server`) | **Pass** | Up to date in 3s (`exit 0`) |
| Server Lint | `npm run lint` (`eslint src test`) | **Pass** | 0 errors, 0 warnings (`exit 0`) |
| Server API Integration Tests | `npm test` (`vitest run`) | **Pass** | 1 file, **18 / 18 tests passed** (`exit 0`) |
| Server Startup Smoke Check | `npm run smoke` (`node test/startup-smoke.js`) | **Pass** | Isolated MongoDB + `src/server.js` served `/api/health` (`connected`, `exit 0`) |
| Client Dependencies | `npm install` (in `nexus/client`) | **Pass** | Up to date in 3s (`exit 0`) |
| Client Lint | `npm run lint` (`eslint src`) | **Pass** | 0 errors, 0 warnings (`exit 0`) |
| Client Production Build | `npm run build` (`vite build`) | **Pass** | 3071 modules transformed; route chunks emitted in `dist/` (`exit 0`) |
| Live Server + Preview Probe | Isolated `src/server.js` + `vite preview` | **Pass** | `/api/health`, HTML shell, CORS header, register, workspace, and dashboard verified |

## Server Integration Test Cases (`nexus/server/test/api.test.js`)

| Suite | Test Case | Expected Result | Observed Result | Status |
| --- | --- | --- | --- | --- |
| Authentication | Registers a user, hashes password (`bcryptjs`), and accepts case-insensitive login | `201` on register, stored hash differs from plaintext, `200` on login | Passed (1185 ms) | **Pass** |
| Authentication | Rejects missing fields (`400`), duplicate email (`409`), and invalid password (`401`) | `400`, `201`, `409`, `401` | Passed (873 ms) | **Pass** |
| Authentication | Protects routes without token, with malformed token, and with expired JWT | `401` across all three cases | Passed (445 ms) | **Pass** |
| Authentication | Reads (`GET /api/users/me`) and updates (`PATCH /api/users/me`) profile; rejects empty body | `200` read, `400` empty update, `200` updated name | Passed (456 ms) | **Pass** |
| Workspace & Project Access | Hides projects from non-members (`GET /api/projects` and `GET /api/projects/:id`) | `404` for non-member | Passed (966 ms) | **Pass** |
| Workspace & Project Access | Allows invited workspace member to read workspace projects | `201` invite, `200` project read | Passed (959 ms) | **Pass** |
| Workspace & Project Access | Validates project input (`400`) and blocks non-owner workspace delete/update (`403`) | `400` invalid name, `403` member delete/patch | Passed (936 ms) | **Pass** |
| Workspace & Project Access | Enforces project ownership on update/delete (`403`), keeps docs with `project: null` on project delete, validates member IDs (`400`), and cascades workspace delete | `403` non-owner, `200` project delete with preserved doc (`project: null`), `400` invalid/owner member removal, `200` workspace cascade delete | Passed (1630 ms) | **Pass** |
| Knowledge Documents | Creates, searches (`?q=gradual`), updates, and deletes documents; verifies `404` after delete | `201`, 1 search hit, `200` update/delete, `404` after delete | Passed (514 ms) | **Pass** |
| Knowledge Documents | Rejects invalid doc (`400`), updates `projectId` -> `project`, filters by category/project, rejects invalid category query (`400`), hides from non-members (`404`) | `400`, `200` with `project` updated, 1 filtered result, `400`, `404` | Passed (978 ms) | **Pass** |
| Tasks | Creates assigned task, updates status/priority, filters by status and `assigneeId=me&priority&q`, deletes task (`404` after) | `201`, `200`, 1 filtered hit each, `200` delete, `404` get | Passed (969 ms) | **Pass** |
| Tasks | Rejects short title (`400`), invalid priority (`400`), non-member assignee (`400`), and invalid status query (`400`) | `400` for all invalid cases | Passed (931 ms) | **Pass** |
| AI Assistant | `generate-tasks` returns Zod-validated task drafts without creating `Task` rows in MongoDB | `200` with draft payload, `Task.countDocuments() === 0` | Passed (508 ms) | **Pass** |
| AI Assistant | Returns configuration error when `GEMINI_API_KEY` is unset | `503` mentioning `GEMINI_API_KEY` | Passed (653 ms) | **Pass** |
| AI Assistant | Rejects malformed non-JSON Gemini output without saving data | `502` | Passed (561 ms) | **Pass** |
| AI Assistant | Supports document-context Q&A, rejects empty question (`400`), maps provider `429` (`429`) and fetch failure (`502`) | `400`, `200` grounded answer, `429`, `502` | Passed (568 ms) | **Pass** |
| Dashboard | Returns user-scoped counts, task status chart data, recent activity, and upcoming deadlines | `200` excluding non-member workspace data | Passed (1047 ms) | **Pass** |
| Health | `GET /api/health` reports `status: "ok"` and `database: "connected"` | `200` | Passed | **Pass** |

## Runtime & Build Verification Details

- **Client Chunking**: `vite build` completed in 881ms with lazy-loaded route bundles (`DashboardPage` 372.24 kB / 107.36 kB gzip, `index` 336.05 kB / 109.66 kB gzip, `DocumentEditorPage` 122.78 kB / 36.95 kB gzip, and smaller per-page chunks). No chunk-size warnings occurred.
- **Live Server + Preview Probe**: Started `node src/server.js` (port 5055, isolated `MongoMemoryServer`) alongside `vite preview` (port 4173, serving `client/dist`):
  - `GET /api/health` returned `200` (`ok`, `connected`).
  - `GET http://127.0.0.1:4173/` returned `200` with `<title>Nexus`.
  - `POST /api/auth/register` with `Origin: http://127.0.0.1:4173` returned `201` with matching `Access-Control-Allow-Origin: http://127.0.0.1:4173`.
  - `POST /api/workspaces` returned `201`, and `GET /api/dashboard` returned `counts.workspaces === 1`.

## Limitations & Unverified Paths

- **Interactive Browser GUI Walkthrough**: A live interactive browser walkthrough was started against an isolated server + `vite preview` and canceled before completion, so manual GUI verification in a local browser is still recommended.
- **Live Gemini API Calls**: All AI tests mock `globalThis.fetch` so no real Gemini API calls or quota were consumed. Live AI responses depend on supplying a valid `GEMINI_API_KEY` in `nexus/server/.env`.
- **CodeZero Extension**: CodeZero (`frigga.code0`) verification is pending user completion in VS Code (see [CODEZERO_USAGE.md](./CODEZERO_USAGE.md)).
