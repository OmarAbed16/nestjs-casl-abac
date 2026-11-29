import { Injectable } from '@nestjs/common';
import { SEED_MEMBERSHIPS, SEED_USERS } from '../data/seed.js';
import type { CurrentUserData, Membership, Role, User } from '../data/types.js';

@Injectable()
export class UsersService {
  private users: User[];
  private memberships: Membership[];

  constructor() {
    // every new app starts from the same seed
    this.users = structuredClone(SEED_USERS);
    this.memberships = structuredClone(SEED_MEMBERSHIPS);
  }

  findWithMemberships(id: number): CurrentUserData | undefined {
    const user = this.users.find((u) => u.id === id);
    if (!user) return undefined;
    return {
      id: user.id,
      role: user.role,
      memberships: this.memberships.filter((m) => m.userId === user.id),
    };
  }

  setRole(id: number, role: Role) {
    const user = this.users.find((u) => u.id === id);
    if (user) user.role = role;
  }
}
