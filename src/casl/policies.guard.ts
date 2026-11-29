import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CaslAbilityFactory } from './casl-ability.factory.js';
import {
  CHECK_POLICIES,
  type PolicyHandler,
} from './check-policies.decorator.js';
import { IS_PUBLIC_KEY } from '../auth/public.decorator.js';

@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private caslAbilityFactory: CaslAbilityFactory,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.reflector.get<boolean>(IS_PUBLIC_KEY, context.getHandler()))
      return true;
    const request = context.switchToHttp().getRequest();
    const ability = this.caslAbilityFactory.createForUser(request.user);
    request.ability = ability;
    const handlers =
      this.reflector.get<PolicyHandler[]>(
        CHECK_POLICIES,
        context.getHandler(),
      ) ?? [];
    if (!handlers.length)
      throw new ForbiddenException('No policy on this route');
    return handlers.every((handler) => handler(ability));
  }
}
