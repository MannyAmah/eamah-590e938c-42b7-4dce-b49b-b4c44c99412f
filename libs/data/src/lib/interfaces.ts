import { Role, TaskCategory, TaskStatus } from './enums';

export interface IUser {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrganization {
  id: string;
  name: string;
  parentId: string | null;
}

export interface IMembership {
  id: string;
  userId: string;
  organizationId: string;
  role: Role;
  createdAt: Date;
}

export interface ITask {
  id: string;
  organizationId: string;
  createdById: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  status: TaskStatus;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPermission {
  id: string;
  key: string;
}

export interface IAuditLog {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId: string | null;
  organizationId: string | null;
  timestamp: Date;
}

export interface IAuthResponse {
  accessToken: string;
  user: IUser;
}

export interface IJwtPayload {
  sub: string;
  email: string;
}
