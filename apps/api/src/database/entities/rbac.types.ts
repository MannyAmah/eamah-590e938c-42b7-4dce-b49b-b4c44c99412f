// Canonical enum definitions — shared with the rest of the monorepo via
// libs/data which re-exports these same values.  Kept here so the TypeORM
// CLI (which runs outside Nx and cannot resolve path aliases) still works.

export enum Role {
  OWNER = 'Owner',
  ADMIN = 'Admin',
  VIEWER = 'Viewer',
}

export enum TaskCategory {
  WORK = 'Work',
  PERSONAL = 'Personal',
}

export enum TaskStatus {
  TODO = 'Todo',
  IN_PROGRESS = 'InProgress',
  DONE = 'Done',
}