import type { Membership, Project, Task, User } from './types.js';

export const SEED_USERS: User[] = [
  { id: 1, name: 'admin', role: 'ADMIN' },
  { id: 2, name: 'owner', role: 'MEMBER' },
  { id: 3, name: 'member', role: 'MEMBER' },
  { id: 4, name: 'outsider', role: 'MEMBER' },
];

export const SEED_PROJECTS: Project[] = [
  { id: 1, name: 'Website' },
  { id: 2, name: 'Mobile App' },
];

export const SEED_MEMBERSHIPS: Membership[] = [
  { projectId: 1, userId: 2, role: 'OWNER' },
  { projectId: 1, userId: 3, role: 'MEMBER' },
  { projectId: 2, userId: 4, role: 'OWNER' },
];

export const SEED_TASKS: Task[] = [
  {
    id: 1,
    title: 'Design home page',
    status: 'TODO',
    archived: false,
    projectId: 1,
    assigneeId: 3,
    createdById: 2,
  },
  {
    id: 2,
    title: 'Write API docs',
    status: 'IN_PROGRESS',
    archived: false,
    projectId: 1,
    assigneeId: 2,
    createdById: 2,
  },
  {
    id: 3,
    title: 'Old landing page',
    status: 'DONE',
    archived: true,
    projectId: 1,
    assigneeId: 3,
    createdById: 2,
  },
  {
    id: 4,
    title: 'Push notifications',
    status: 'TODO',
    archived: false,
    projectId: 2,
    assigneeId: 4,
    createdById: 4,
  },
];
