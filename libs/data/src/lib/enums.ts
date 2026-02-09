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

export enum Permission {
  TASKS_CREATE = 'tasks:create',
  TASKS_READ = 'tasks:read',
  TASKS_UPDATE = 'tasks:update',
  TASKS_DELETE = 'tasks:delete',
  AUDIT_READ = 'audit:read',
  ORGANIZATION_MANAGE = 'organization:manage',
}
