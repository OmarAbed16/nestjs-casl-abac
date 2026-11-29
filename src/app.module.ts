import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { FakeUserGuard } from './auth/fake-user.guard.js';
import { UsersModule } from './users/users.module.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [UsersModule, TasksModule],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: FakeUserGuard },
  ],
})
export class AppModule {}
