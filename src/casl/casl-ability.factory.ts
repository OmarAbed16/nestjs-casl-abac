import { Injectable } from '@nestjs/common';
import { AbilityBuilder, createMongoAbility } from '@casl/ability';
import type { AppAbility } from './app-ability.js';
import type { CurrentUserData } from '../data/types.js';

@Injectable()
export class CaslAbilityFactory {
  createForUser(user: CurrentUserData): AppAbility {
    // never build an ability without an id
    if (user.id == null) throw new Error('Ability built without a user');
    const { can, cannot, build } = new AbilityBuilder<AppAbility>(
      createMongoAbility,
    );
    if (user.role === 'ADMIN') {
      can('manage', 'all');
      return build();
    }
    const memberOf = user.memberships.map((m) => m.projectId);
    const ownerOf = user.memberships
      .filter((m) => m.role === 'OWNER')
      .map((m) => m.projectId);
    can('read', 'Task', { projectId: { $in: memberOf } }); // R1
    if (memberOf.length) {
      can('update', 'Task', ['title', 'status'], {
        assigneeId: user.id,
        projectId: { $in: memberOf },
      }); // R2
    }
    if (ownerOf.length) {
      can(['create', 'update', 'delete'], 'Task', {
        projectId: { $in: ownerOf },
      }); // R3
    }
    cannot(['update', 'delete'], 'Task', { archived: true }).because(
      'Archived tasks are locked',
    ); // R4
    return build();
  }
}
