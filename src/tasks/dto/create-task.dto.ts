import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsInt()
  projectId: number;

  @IsOptional()
  @IsInt()
  assigneeId?: number | null;
}
