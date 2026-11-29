import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { CheckPolicies } from '../casl/check-policies.decorator.js';
import { CurrentAbility } from '../casl/current-ability.decorator.js';
import type { AppAbility } from '../casl/app-ability.js';
import type { CurrentUserData } from '../data/types.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @CheckPolicies((a) => a.can('read', 'Task'))
  findAll(
    @CurrentAbility() ability: AppAbility,
    @Query('status') status?: string,
  ) {
    return this.tasksService.findAll(ability, status);
  }

  @Get(':id')
  @CheckPolicies((a) => a.can('read', 'Task'))
  findOne(
    @CurrentAbility() ability: AppAbility,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.tasksService.findOne(ability, id);
  }

  @Post()
  @CheckPolicies((a) => a.can('create', 'Task'))
  create(
    @CurrentAbility() ability: AppAbility,
    @Body() dto: CreateTaskDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.tasksService.create(ability, dto, user.id);
  }

  @Patch(':id')
  @CheckPolicies((a) => a.can('update', 'Task'))
  update(
    @CurrentAbility() ability: AppAbility,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasksService.update(ability, id, dto);
  }

  @Delete(':id')
  @CheckPolicies((a) => a.can('delete', 'Task'))
  remove(
    @CurrentAbility() ability: AppAbility,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.tasksService.remove(ability, id);
  }
}
