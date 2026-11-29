import { AbilityBuilder, createMongoAbility, subject } from '@casl/ability';

const { can, build } = new AbilityBuilder(createMongoAbility);
can('read', 'Task');
can('update', 'Task', { assigneeId: 3 });
const a = build();
console.log(a.can('update', 'Task'));
console.log(a.can('update', subject('Task', { id: 1, assigneeId: 3 })));
console.log(a.can('update', subject('Task', { id: 2, assigneeId: 2 })));
console.log(a.can('update', { id: 1, assigneeId: 3 }));
