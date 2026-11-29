import { Injectable, NotFoundException } from '@nestjs/common';
import { ForbiddenError, subject } from '@casl/ability';
import { SEED_TASKS } from '../data/seed.js';
import type { Task } from '../data/types.js';
import type { AppAbility } from '../casl/app-ability.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';

@Injectable()
export class TasksService {
  private tasks: Task[];
  private nextId: number;

  constructor() {
    // the data lives in memory: every restart brings the seed back
    this.tasks = structuredClone(SEED_TASKS);
    this.nextId = this.tasks.length + 1;
  }

  findAll(ability: AppAbility, status?: string) {
    return this.tasks.filter(
      (t) =>
        ability.can('read', subject('Task', { ...t })) &&
        (!status || t.status === status),
    );
  }

  findOne(ability: AppAbility, id: number) {
    const task = this.byId(id);
    if (ability.cannot('read', subject('Task', { ...task })))
      throw new NotFoundException('Task not found');
    return task;
  }

  create(ability: AppAbility, dto: CreateTaskDto, userId: number) {
    const task: Task = {
      id: this.nextId,
      title: dto.title,
      status: 'TODO',
      archived: false,
      projectId: dto.projectId,
      assigneeId: dto.assigneeId ?? null,
      createdById: userId,
    };
    ForbiddenError.from(ability).throwUnlessCan(
      'create',
      subject('Task', { ...task }),
    );
    this.nextId++;
    this.tasks.push(task);
    return task;
  }

  update(ability: AppAbility, id: number, dto: UpdateTaskDto) {
    const task = this.findOne(ability, id);
    ForbiddenError.from(ability).throwUnlessCan(
      'update',
      subject('Task', { ...task }),
    );
    for (const [field, value] of Object.entries(dto))
      if (value !== undefined)
        ForbiddenError.from(ability).throwUnlessCan(
          'update',
          subject('Task', { ...task }),
          field,
        );
    // copy only the fields the client really sent
    const sent = Object.entries(dto).filter(([, value]) => value !== undefined);
    Object.assign(task, Object.fromEntries(sent));
    return task;
  }

  remove(ability: AppAbility, id: number) {
    const task = this.findOne(ability, id);
    ForbiddenError.from(ability).throwUnlessCan(
      'delete',
      subject('Task', { ...task }),
    );
    this.tasks = this.tasks.filter((t) => t.id !== id);
    return task;
  }

  private byId(id: number) {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }
}
