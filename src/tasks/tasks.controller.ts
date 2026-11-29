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
import type { CurrentUserData } from '../data/types.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @CheckPolicies((a) => a.can('read', 'Task'))
  findAll(@Query('status') status?: string) {
    return this.tasksService.findAll(status);
  }

  @Get(':id')
  @CheckPolicies((a) => a.can('read', 'Task'))
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.tasksService.findOne(id);
  }

  @Post()
  @CheckPolicies((a) => a.can('create', 'Task'))
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: CurrentUserData) {
    return this.tasksService.create(dto, user.id);
  }

  @Patch(':id')
  @CheckPolicies((a) => a.can('update', 'Task'))
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(id, dto);
  }

  @Delete(':id')
  @CheckPolicies((a) => a.can('delete', 'Task'))
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.tasksService.remove(id);
  }
}
