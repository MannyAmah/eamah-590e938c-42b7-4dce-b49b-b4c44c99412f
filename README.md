# Secure Task Management System

A full-stack task management application with role-based access control (RBAC), built as an NX monorepo with NestJS, Angular, and TypeORM.

---

## Setup Instructions

### Prerequisites

- Node.js >= 18
- npm >= 9

### Installation

```bash
npm install
```

### Environment Configuration

Copy the example env file:

```bash
cp .env.example .env
```

Environment variables:

| Variable        | Description                 | Default                    |
| --------------- | --------------------------- | -------------------------- |
| `API_PORT`      | Backend server port         | `3000`                     |
| `CORS_ORIGIN`   | Allowed CORS origin         | `http://localhost:4200`    |
| `DB_TYPE`       | Database type               | `sqlite`                   |
| `DB_PATH`       | Path to SQLite file         | `./data/dev.db`            |
| `JWT_SECRET`    | Secret key for signing JWTs | _(must be set)_            |
| `JWT_EXPIRES_IN`| Token expiration time       | `3600s`                    |

### Database Setup

Run migrations to create all tables:

```bash
npm run db:migrate:run
```

The seed service automatically populates permissions and role-permission mappings on app startup.

### Running the Applications

```bash
# Backend API (http://localhost:3000/api)
npx nx serve api

# Frontend Dashboard (http://localhost:4200)
npx nx serve dashboard
```

### Demo Credentials

On first startup, the seed service creates a pre-configured Owner account:

| Field    | Value                   |
| -------- | ----------------------- |
| Email    | `emmaamah23@gmail.com`  |
| Password | `owner@123`             |
| Role     | Owner                   |

Login at `http://localhost:4200/login` with these credentials to access the full Owner dashboard immediately.

### Running Tests

```bash
# All backend tests (unit + integration — 68 tests)
npx nx test api

# All frontend tests (unit + component — 45 tests)
npx nx test dashboard
```

---

## Architecture Overview

### NX Monorepo Layout

```
apps/
  api/          → NestJS backend (REST API, JWT auth, RBAC guards)
  dashboard/    → Angular frontend (TailwindCSS, CDK drag-drop)

libs/
  data/         → Shared TypeScript enums, interfaces, and DTOs
  auth/         → Reusable RBAC decorators and guards
```

**Rationale:** The monorepo structure enables code sharing between frontend and backend. Shared libraries (`data`, `auth`) enforce consistency — DTOs defined once are used for both validation and typing. The `auth` library is framework-aware (NestJS decorators/guards) but does not depend on app-level entities, keeping it reusable.

### Shared Libraries

- **`@nx-tmp/data`** — Enums (`Role`, `TaskCategory`, `TaskStatus`), interfaces (`IUser`, `ITask`, etc.), and validated DTOs (`RegisterDto`, `CreateTaskDto`, etc.) using `class-validator`.
- **`@nx-tmp/auth`** — `@RequirePermissions()` decorator, `@CurrentUser()` param decorator, `JwtAuthGuard` (Passport JWT), and `RbacGuard` (permission-checking guard using raw SQL via TypeORM `DataSource` to avoid entity coupling).

### Backend Module Structure

```
AppModule
├── ConfigModule          (global .env loading)
├── DatabaseModule        (TypeORM + SQLite)
├── AuthModule            (JWT register/login, Passport strategy)
├── OrganizationsModule   (org CRUD, membership management)
├── TasksModule           (task CRUD with RBAC enforcement)
├── AuditModule           (audit logging interceptor + endpoint)
└── SeedModule            (auto-seeds permissions on startup)
```

---

## Data Model

### Entity Relationship Diagram

```
┌──────────┐     ┌──────────────┐     ┌──────────────────┐
│  Users   │────<│ Memberships  │>────│  Organizations   │
│          │     │              │     │                  │
│ id (PK)  │     │ userId (FK)  │     │ id (PK)          │
│ email    │     │ orgId (FK)   │     │ name             │
│ passHash │     │ role         │     │ parentId (FK,self)│
│ created  │     │ UNIQUE(u,o)  │     │                  │
│ updated  │     └──────────────┘     └──────────────────┘
└──────────┘                                  │
     │                                        │
     │         ┌──────────────┐               │
     └────────<│    Tasks     │>──────────────┘
               │              │
               │ id (PK)      │
               │ orgId (FK)   │     ┌──────────────┐     ┌─────────────────┐
               │ createdBy(FK)│     │ Permissions  │────<│ RolePermissions │
               │ title        │     │              │     │                 │
               │ description  │     │ id (PK)      │     │ role            │
               │ category     │     │ key (UNIQUE)  │     │ permId (FK)     │
               │ status       │     └──────────────┘     │ UNIQUE(role,perm)│
               │ order        │                          └─────────────────┘
               │ created      │
               │ updated      │     ┌──────────────┐
               └──────────────┘     │  AuditLogs   │
                                    │ id, userId   │
                                    │ method, path │
                                    │ statusCode   │
                                    │ orgId, time  │
                                    └──────────────┘
```

### Schema Description

| Entity            | Purpose                                                        |
| ----------------- | -------------------------------------------------------------- |
| **User**          | Registered user with bcrypt-hashed password                    |
| **Organization**  | Workspace with 2-level hierarchy (parent/child)                |
| **Membership**    | Joins users to orgs with a role (Owner/Admin/Viewer)           |
| **Task**          | Work item scoped to an organization, with status and ordering  |
| **Permission**    | Named capability key (e.g. `tasks:create`, `audit:read`)       |
| **RolePermission**| Maps roles to permissions (the RBAC matrix)                    |
| **AuditLog**      | Records every API request (method, path, status, user, org)    |

---

## Access Control Implementation

### Role Hierarchy

| Role     | Inherits From   | Permissions                                              |
| -------- | --------------- | -------------------------------------------------------- |
| **Owner**| Admin, Viewer   | tasks:create, tasks:read, tasks:update, tasks:delete, audit:read, organization:manage |
| **Admin**| Viewer          | tasks:create, tasks:read, tasks:update, tasks:delete, audit:read |
| **Viewer**| —              | tasks:read                                                |

Role inheritance is implemented in `RbacGuard`: when checking an Owner's permissions, the guard also checks Admin and Viewer permissions. This means any permission granted to a Viewer is automatically available to Admin and Owner.

### How It Works

1. **Authentication**: User logs in via `POST /api/auth/login`, receives a JWT. All subsequent requests include `Authorization: Bearer <token>`.
2. **JWT Verification**: `JwtAuthGuard` (Passport) extracts and verifies the token, attaches the `User` entity to `req.user`.
3. **Permission Check**: `RbacGuard` reads the `@RequirePermissions()` metadata, resolves the target `organizationId` from the request, queries the user's membership role, applies role inheritance, and checks the `role_permissions` table.
4. **Scope Enforcement**: Task queries are scoped — Viewers only see tasks they created; Owners/Admins see all tasks in the organization.

### Organization Hierarchy

- Organizations support a 2-level hierarchy (parent → child).
- Creating a child under a child is rejected (enforced in the service layer).
- The organization creator automatically becomes the Owner.
- Only Owners can assign Admin roles; Admins can add Viewers.

---

## API Documentation

### Authentication

| Method | Endpoint              | Body                              | Response                           |
| ------ | --------------------- | --------------------------------- | ---------------------------------- |
| POST   | `/api/auth/register`  | `{ email, password }`             | `{ accessToken, user }` (201)      |
| POST   | `/api/auth/login`     | `{ email, password }`             | `{ accessToken, user }` (200)      |

**Sample request:**
```json
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "securepass123"
}
```

**Sample response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "a1b2c3d4-...",
    "email": "user@example.com",
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
}
```

### Organizations (requires JWT)

| Method | Endpoint                                    | Body / Params                | Response              |
| ------ | ------------------------------------------- | ---------------------------- | --------------------- |
| POST   | `/api/organizations`                        | `{ name, parentId? }`        | Organization (201)    |
| GET    | `/api/organizations`                        | —                            | Organization[] (200)  |
| POST   | `/api/organizations/:orgId/members`         | `{ email, password, role }`  | Membership (201)      |
| GET    | `/api/organizations/:orgId/members`         | —                            | Membership[] (200)    |

### Tasks (requires JWT + RBAC)

| Method | Endpoint                          | Permission       | Body / Query                                       |
| ------ | --------------------------------- | ---------------- | -------------------------------------------------- |
| POST   | `/api/tasks`                      | `tasks:create`   | `{ organizationId, title, category, description?, status? }` |
| GET    | `/api/tasks?organizationId=...`   | `tasks:read`     | Query: `organizationId`, `status?`, `category?`    |
| PUT    | `/api/tasks/:id`                  | `tasks:update`   | `{ title?, description?, category?, status?, order? }` |
| DELETE | `/api/tasks/:id`                  | `tasks:delete`   | Query: `organizationId`                            |
| PUT    | `/api/tasks/reorder/:orgId`       | `tasks:update`   | `{ taskIds: string[] }`                            |

### Audit Log (requires JWT + RBAC)

| Method | Endpoint                             | Permission    | Query                              |
| ------ | ------------------------------------ | ------------- | ---------------------------------- |
| GET    | `/api/audit-log?organizationId=...`  | `audit:read`  | `organizationId`, `limit?`, `offset?` |

---

## Testing Strategy

### Backend — Unit Tests (Jest)

| Suite | File | Tests | Coverage |
| ----- | ---- | ----- | -------- |
| **RBAC Service** | `rbac.service.spec.ts` | 17 | `hasPermission` for all roles, `canActAs` hierarchy, `getPermissionsForRole`, `getHighestRole`, `canPerformAction` |
| **Auth Service** | `auth.service.spec.ts` | 13 | Register (creates user + org + membership, hashes password, normalizes email, rejects duplicates), Verify (valid/invalid/expired tokens), Login (valid credentials, wrong password, missing user, email normalization, JWT payload, no-membership edge case) |
| **Tasks Service** | `tasks.service.spec.ts` | 18 | CRUD operations with RBAC enforcement — Owner/Admin see all tasks, Viewer sees only own; create, update, delete with permission checks; reorder; 404 handling |

### Backend — Integration Tests (Jest + Supertest)

The integration suite (`app.integration.spec.ts`) spins up the full NestJS app with an in-memory SQLite database:

- **Auth** (5 tests): Register, duplicate rejection, login, invalid password, input validation
- **Organizations** (4 tests): Create org, list orgs, unauthenticated rejection, add members
- **Tasks + RBAC** (6 tests): Owner creates/lists/updates/deletes tasks, Viewer sees only own tasks, Viewer cannot delete
- **Audit Log** (2 tests): Owner can view, Viewer is denied

### Frontend — Unit & Component Tests (Jest + Angular TestBed)

| Suite | File | Tests | Coverage |
| ----- | ---- | ----- | -------- |
| **Auth Service** | `auth.service.spec.ts` | 9 | Initial state, localStorage token restoration, register/verify/login HTTP calls, logout clears state, `getToken()` |
| **Theme Service** | `theme.service.spec.ts` | 6 | Default OS preference detection, localStorage persistence, toggle between light/dark, `document.documentElement` class management |
| **Role Service** | `role.service.spec.ts` | 5 | Route mapping for Owner → `/dashboard/owner`, Admin → `/dashboard/admin`, Viewer → `/dashboard/viewer`, null/unknown fallback to `/login` |
| **Task Panel** | `task-panel.component.spec.ts` | 23 | Computed signals (todo/inProgress/done counts), column task filtering, keyboard shortcuts (N/E/Escape), form open/close/save, canEdit enforcement |
| **App Component** | `app.spec.ts` | 2 | Component creation, router-outlet rendering |

### Test Totals

```
Backend:   68 passed (6 suites)
Frontend:  45 passed (5 suites)
Total:    113 passed (11 suites)
```

---

## Bonus Features

### Dark / Light Mode Toggle
A `ThemeService` detects the user's OS color-scheme preference on first visit and persists the choice in `localStorage`. A toggle button in the dashboard sidebar switches between light and dark themes instantly by adding/removing the `dark` class on `<html>`, leveraging TailwindCSS's `darkMode: 'class'` strategy.

### Task Completion Bar Chart
The Owner and Admin dashboards include a visual bar chart that breaks down task counts by status (To Do, In Progress, Done). The chart is rendered with pure CSS (no third-party charting library) and updates reactively via Angular signals whenever tasks change.

### Keyboard Shortcuts
The task panel supports keyboard shortcuts for power users:
- **N** — Open the "New Task" form
- **E** — Edit the selected task
- **Escape** — Close an open form

Shortcuts are handled via Angular `@HostListener('document:keydown')` and are only active when no input element is focused.

---

## Future Considerations

### Advanced Role Delegation
- Configurable permission sets per organization (custom roles beyond Owner/Admin/Viewer)
- Permission delegation: Admins could grant specific permissions to other users

### Production-Ready Security
- **JWT Refresh Tokens**: Short-lived access tokens + long-lived refresh tokens with rotation
- **CSRF Protection**: Double-submit cookie pattern for the Angular SPA
- **RBAC Caching**: Cache role-permission lookups in memory (or Redis) to avoid per-request DB queries. Invalidate on role or permission changes.
- **Rate Limiting**: Protect auth endpoints against brute-force attacks
- **Password Policy**: Enforce complexity requirements, breach detection (haveibeenpwned API)

### Scaling Permission Checks
- Denormalize the user's effective permissions into the JWT payload to eliminate DB lookups on every request
- Use materialized permission sets updated via event-driven architecture
- Implement hierarchical organization permission inheritance (child orgs inherit parent policies)

### Known Tradeoffs
- Enums are duplicated between `libs/data` and `apps/api/src/database/entities/rbac.types.ts` because the TypeORM CLI runs outside the Nx build system and cannot resolve path aliases. Both define identical values.
- The `RbacGuard` uses raw SQL queries instead of TypeORM repositories to avoid coupling the shared `libs/auth` library to app-level entity classes.
- Audit logging is fire-and-forget (non-blocking) — a failed log write does not affect the API response.
- For PUT/DELETE on individual tasks, the client must pass `organizationId` as a query parameter so the RBAC guard can determine the permission scope.
