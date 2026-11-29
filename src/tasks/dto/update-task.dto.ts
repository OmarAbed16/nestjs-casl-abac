import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';
import type { TaskStatus } from '../../data/types.js';

const STATUSES: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];

// No projectId: moving a task to another project is not a feature.
export class UpdateTaskDto {
  // checked when sent; null is refused (400), not stored
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(STATUSES)
  status?: TaskStatus;

  // null is allowed here: it means "unassign"
  @IsOptional()
  @IsInt()
  assigneeId?: number | null;
}
