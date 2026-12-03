export type Role = 'ADMIN' | 'MEMBER';
export type ProjectRole = 'OWNER' | 'MEMBER';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface User {
  id: number;
  name: string;
  role: Role;
}

export interface Project {
  id: number;
  name: string;
}

export interface Membership {
  projectId: number;
  userId: number;
  role: ProjectRole;
}

export interface Task {
  id: number;
  title: string;
  status: TaskStatus;
  archived: boolean;
  projectId: number;
  assigneeId: number | null;
  createdById: number;
}

export interface CurrentUserData {
  id: number;
  role: Role;
  memberships: Membership[];
}
