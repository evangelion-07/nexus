# CodeZero (`frigga.code0`) Usage Log

**Status**: **Prompts executed by user in VS Code (`2026-12-18`); CodeZero response summaries & final review notes pending user copy/paste from the CodeZero panel.**

## Environment & Blocker Investigation

1. **IDE Panel Availability**: `frigga.code0` (CodeZero) is an interactive VS Code extension panel that cannot be driven directly from an automated CLI session.
2. **Resolved Guidance for `GIT_CONFIG_VALUE_0`**:
   - Standalone PowerShell checks showed `GIT_CONFIG_VALUE_0` was not set globally (only `GIT_EDITOR` was present), indicating the error came from the VS Code extension-host Git environment or the unborn `main` branch in the parent `Frigga Cloud Project/` folder.
   - Opening VS Code directly on `nexus/` with `GIT_CONFIG_*` cleared resolves the environment conflict.

## Recorded CodeZero Prompts (User-Reported `2026-12-18`)

The table below logs the exact prompts the user reported running in CodeZero. Response summaries and independent review columns are left marked **Pending paste** until the user copies CodeZero's actual replies here (no CodeZero output was invented).

| # | Date | Prompt Used | CodeZero Response / Change | Independent Review | Verification Result |
| --- | --- | --- | --- | --- | --- |
| 1 | 2026-12-18 | `Check server/src/controllers/ai.controller.js and client/src/pages/AssistantPage.jsx to verify that Gemini API keys stay server-side, malformed AI JSON returns a 502, and generate-tasks drafts always require explicit user approval before calling POST /api/tasks.` | _Pending paste from VS Code CodeZero panel_ (no files edited directly by CodeZero) | _Pending user review_ | Verified independently in `server/test/api.test.js` (18/18 tests passing) |
| 2 | 2026-12-18 | `Review server/src/controllers/workspace.controller.js, server/src/services/access.service.js, and server/src/routes/workspace.routes.js. Check whether all role checks (owner, admin, member) and param validations prevent privilege escalation or unauthorized member removal, and suggest any edge cases worth tightening.` | _Pending paste from VS Code CodeZero panel_ (no files edited directly by CodeZero) | _Pending user review_; follow-up fix added in `workspace.controller.js` to unassign tasks when removing a workspace member | Verified via `npm test` (`18/18`) & `npm run lint` |
| 3 | 2026-12-18 | `are the unit testing cases done?` | _Pending paste from VS Code CodeZero panel_ | _Pending user review_ | `npm test` runs 18 Vitest + Supertest integration tests (`exit 0`) |
| 4 | 2026-12-18 | `was the testing done?` | _Pending paste from VS Code CodeZero panel_ | _Pending user review_ | `npm run lint`, `npm test`, `npm run smoke`, and client `npm run lint` + `npm run build` all pass |
| 5 | 2026-12-18 | `also was the code looks sloppy and also regarding the writiing of code is it okay or good or bad?` | _Pending paste from VS Code CodeZero panel_ | _Pending user review_ | `eslint` passes with 0 errors and 0 warnings on both `server` and `client` |
| 6 | 2026-12-18 | `can this project survive 1 million users at a tijme` | _Pending paste from VS Code CodeZero panel_ | _Pending user review_ | See architectural notes below on single-node limits vs horizontal scaling |

## Simple Short Human-Style Prompts (Ready to Copy/Reuse)

- `is there any security bug in auth or jwt?`
- `what happens if someone deletes a workspace or project?`
- `any missing error handling on the frontend?`
- `is this ready to deploy or what's missing?`
- `check if any secret or .env is exposed anywhere`
- `will the dashboard slow down with lots of tasks?`
