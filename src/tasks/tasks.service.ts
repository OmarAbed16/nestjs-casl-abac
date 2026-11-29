import { Injectable, NotFoundException } from '@nestjs/common';
import { SEED_TASKS } from '../data/seed.js';
import type { Task } from '../data/types.js';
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

  findAll(status?: string) {
    return this.tasks.filter((t) => !status || t.status === status);
  }

  findOne(id: number) {
    return this.byId(id);
  }

  create(dto: CreateTaskDto, userId: number) {
    const task: Task = {
      id: this.nextId,
      title: dto.title,
      status: 'TODO',
      archived: false,
      projectId: dto.projectId,
      assigneeId: dto.assigneeId ?? null,
      createdById: userId,
    };
    this.nextId++;
    this.tasks.push(task);
    return task;
  }

  update(id: number, dto: UpdateTaskDto) {
    const task = this.byId(id);
    // copy only the fields the client really sent
    const sent = Object.entries(dto).filter(([, value]) => value !== undefined);
    Object.assign(task, Object.fromEntries(sent));
    return task;
  }

  remove(id: number) {
    const task = this.byId(id);
    this.tasks = this.tasks.filter((t) => t.id !== id);
    return task;
  }

  private byId(id: number) {
    const task = this.tasks.find((t) => t.id === id);
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }
}
