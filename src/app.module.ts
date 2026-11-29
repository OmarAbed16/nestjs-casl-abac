import { Module, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { FakeUserGuard } from './auth/fake-user.guard.js';
import { TasksModule } from './tasks/tasks.module.js';
import { UsersModule } from './users/users.module.js';
import { CaslModule } from './casl/casl.module.js';
import { PoliciesGuard } from './casl/policies.guard.js';
import { ReportsController } from './reports/reports.controller.js';
import { ForbiddenErrorFilter } from './casl/forbidden-error.filter.js';

@Module({
  imports: [UsersModule, TasksModule, CaslModule],
  controllers: [AppController, ReportsController],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    },
    { provide: APP_GUARD, useClass: FakeUserGuard },
    { provide: APP_GUARD, useClass: PoliciesGuard },
    { provide: APP_FILTER, useClass: ForbiddenErrorFilter },
  ],
})
export class AppModule {}
