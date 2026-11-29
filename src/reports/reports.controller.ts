import { Controller, Get } from '@nestjs/common';

@Controller('reports')
export class ReportsController {
  @Get('stats')
  stats() {
    return { tasks: 4 };
  }
}
