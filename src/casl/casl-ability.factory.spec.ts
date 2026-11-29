import { CaslAbilityFactory } from './casl-ability.factory.js';
import { subject } from '@casl/ability';
import { SEED_TASKS } from '../data/seed.js';
import { UsersService } from '../users/users.service.js';
import type { Action, AppAbility } from './app-ability.js';
import type { Task } from '../data/types.js';

describe('CaslAbilityFactory', () => {
  const [T1, T2, T3, T4] = SEED_TASKS;
  const users = new UsersService();
  const factory = new CaslAbilityFactory();
  const [admin, owner, member, outsider] = [1, 2, 3, 4].map((id) =>
    factory.createForUser(users.findWithMemberships(id)!),
  );

  type Row = [string, AppAbility, Action, Task | 'Task', boolean, string?];
  const rows: Row[] = [
    ['member update T1', member, 'update', T1, true],
    ['member update T2', member, 'update', T2, false],
    ['member assigneeId T1', member, 'update', T1, false, 'assigneeId'],
    ['member create', member, 'create', 'Task', false],
    ['admin update T1', admin, 'update', T1, true],
    ['admin update T2', admin, 'update', T2, true],
    ['admin update T3 (archived)', admin, 'update', T3, true],
    ['owner update T1', owner, 'update', T1, true],
    ['owner update T2', owner, 'update', T2, true],
    ['owner update T3 (archived)', owner, 'update', T3, false],
    ['member update T3 (archived)', member, 'update', T3, false],
    ['outsider update T1', outsider, 'update', T1, false],
    ['outsider update T2', outsider, 'update', T2, false],
    ['outsider update T3 (archived)', outsider, 'update', T3, false],
    ['admin read T1', admin, 'read', T1, true],
    ['admin read T4', admin, 'read', T4, true],
    ['owner read T1', owner, 'read', T1, true],
    ['owner read T4', owner, 'read', T4, false],
    ['member read T1', member, 'read', T1, true],
    ['member read T4', member, 'read', T4, false],
    ['outsider read T1', outsider, 'read', T1, false],
    ['outsider read T4', outsider, 'read', T4, true],
    ['member status T1', member, 'update', T1, true, 'status'],
    ['owner assigneeId T1', owner, 'update', T1, true, 'assigneeId'],
    [
      'outsider assigned T1',
      outsider,
      'update',
      { ...T1, assigneeId: 4 },
      false,
    ],
    ['owner delete T3 (archived)', owner, 'delete', T3, false],
    ['owner create in project 1', owner, 'create', { ...T1, id: 99 }, true],
    [
      'owner create in project 2',
      owner,
      'create',
      { ...T1, id: 99, projectId: 2 },
      false,
    ],
  ];

  it.each(rows)('%s', (_name, ability, action, task, expected, field) => {
    const target = task === 'Task' ? task : subject('Task', { ...task });
    expect(ability.can(action, target, field)).toBe(expected);
  });

  it("checks the stored task, not the client's copy", () => {
    expect(member.can('update', subject('Task', { ...T2 }))).toBe(false);
    expect(
      member.can('update', subject('Task', { ...T2, assigneeId: 3 })),
    ).toBe(true);
  });

  it('building an ability without a user id throws', () => {
    expect(() => factory.createForUser({ id: undefined } as any)).toThrow(
      'Ability built without a user',
    );
  });
});
