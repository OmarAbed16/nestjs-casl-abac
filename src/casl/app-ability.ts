import type { ForcedSubject, MongoAbility } from '@casl/ability';
import type { Task } from '../data/types.js';

export type Action = 'manage' | 'create' | 'read' | 'update' | 'delete';
export type AppSubjects = 'Task' | (Task & ForcedSubject<'Task'>) | 'all';
export type AppAbility = MongoAbility<[Action, AppSubjects]>;
