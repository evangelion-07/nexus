# Nexus Database Schema

Nexus uses MongoDB with six Mongoose models in `server/src/models/`. All schemas enable `{ timestamps: true }` (`createdAt`, `updatedAt`).

## Entity Relationships

- A **User** can belong to many **Workspaces** via `workspace.members[]` and can own workspaces (`workspace.owner`) and projects (`project.owner`).
- A **Workspace** contains **Projects**, **Documents**, **Tasks**, and **Activities**.
- A **Project** optionally groups **Documents** (`document.project`) and **Tasks** (`task.project`). Deleting a project sets `project = null` on related documents and tasks; deleting a workspace removes all child projects, documents, tasks, and activities.

## Collections

### 1. `users` (`User.js`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `name` | String | Required, trimmed, length 2–80 |
| `email` | String | Required, unique, lowercase, trimmed, indexed |
| `passwordHash` | String | Required, `select: false` (bcrypt hash) |

### 2. `workspaces` (`Workspace.js`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `name` | String | Required, trimmed, length 2–100 |
| `description` | String | Trimmed, max 2000, default `""` |
| `owner` | ObjectId -> `User` | Required, indexed |
| `members` | Array | Subdocuments `{ user: ObjectId -> User, role: "owner" \| "admin" \| "member", addedAt: Date }` |

**Indexes**: `{ "members.user": 1 }`, `{ owner: 1 }`.

### 3. `projects` (`Project.js`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `name` | String | Required, trimmed, length 2–120 |
| `description` | String | Trimmed, max 3000, default `""` |
| `status` | String | Enum `["Planning", "Active", "On Hold", "Completed"]`, default `"Active"` |
| `workspace` | ObjectId -> `Workspace` | Required, indexed |
| `owner` | ObjectId -> `User` | Required |

**Indexes**: `{ workspace: 1, name: 1 }`.

### 4. `documents` (`Document.js`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `title` | String | Required, trimmed, length 2–180 |
| `category` | String | Enum `["General", "Engineering", "Product", "Meeting notes", "Research", "Process"]`, default `"General"` |
| `content` | String | Default `""`, max 100,000 chars (Markdown) |
| `tags` | `[String]` | Trimmed, max 40 chars each |
| `workspace` | ObjectId -> `Workspace` | Required, indexed |
| `project` | ObjectId -> `Project` | Nullable, default `null`, indexed |
| `createdBy` | ObjectId -> `User` | Required |
| `updatedBy` | ObjectId -> `User` | Required |

**Indexes**: `{ workspace: 1, title: "text", content: "text" }`, `{ project: 1 }`.

### 5. `tasks` (`Task.js`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `title` | String | Required, trimmed, length 2–180 |
| `description` | String | Trimmed, max 5000, default `""` |
| `status` | String | Enum `["To Do", "In Progress", "Review", "Completed"]`, default `"To Do"`, indexed |
| `priority` | String | Enum `["Low", "Medium", "High", "Critical"]`, default `"Medium"`, indexed |
| `dueDate` | Date | Nullable, default `null`, indexed |
| `workspace` | ObjectId -> `Workspace` | Required, indexed |
| `project` | ObjectId -> `Project` | Nullable, default `null`, indexed |
| `assignee` | ObjectId -> `User` | Nullable, default `null` |
| `createdBy` | ObjectId -> `User` | Required |

**Indexes**: `{ workspace: 1, status: 1, dueDate: 1 }`, `{ project: 1 }`.

### 6. `activities` (`Activity.js`)
| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `workspace` | ObjectId -> `Workspace` | Required, indexed |
| `actor` | ObjectId -> `User` | Required |
| `action` | String | Required, max 80 (e.g., `"created"`, `"updated"`, `"deleted"`) |
| `entityType` | String | Enum `["project", "document", "task", "workspace"]`, required |
| `entityId` | ObjectId | Required |
| `label` | String | Required, max 180 |

**Indexes**: `{ workspace: 1, createdAt: -1 }`.
