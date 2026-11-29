import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentAbility = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest().ability,
);
