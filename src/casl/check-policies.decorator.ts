import { SetMetadata } from '@nestjs/common';
import type { AppAbility } from './app-ability.js';

export type PolicyHandler = (ability: AppAbility) => boolean;
export const CHECK_POLICIES = 'check_policies';
export const CheckPolicies = (...handlers: PolicyHandler[]) =>
  SetMetadata(CHECK_POLICIES, handlers);
