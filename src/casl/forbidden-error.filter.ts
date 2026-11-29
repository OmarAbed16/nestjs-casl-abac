import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { ForbiddenError } from '@casl/ability';
import type { Response } from 'express';
import type { AppAbility } from './app-ability.js';

@Catch(ForbiddenError)
export class ForbiddenErrorFilter implements ExceptionFilter {
  catch(error: ForbiddenError<AppAbility>, host: ArgumentsHost) {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(403)
      .json({ message: error.message, error: 'Forbidden', statusCode: 403 });
  }
}
