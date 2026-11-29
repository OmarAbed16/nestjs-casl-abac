import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UsersService } from '../users/users.service.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';

// A stand-in for a real login: the x-user-id header says who you are.
// Never trust a header like this in a real app.
@Injectable()
export class FakeUserGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private usersService: UsersService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    if (this.reflector.get<boolean>(IS_PUBLIC_KEY, context.getHandler()))
      return true;
    const request = context.switchToHttp().getRequest();
    const raw = request.headers['x-user-id'];
    const id = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
    const user = this.usersService.findWithMemberships(id);
    if (!user) throw new UnauthorizedException('Send x-user-id: 1 to 4');
    request.user = user;
    return true;
  }
}
