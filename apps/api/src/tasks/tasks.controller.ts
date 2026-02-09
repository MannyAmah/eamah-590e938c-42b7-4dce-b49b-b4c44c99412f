import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto, UpdateTaskDto, ReorderTasksDto } from '@nx-tmp/data';
import {
  JwtAuthGuard,
  RbacGuard,
  RequirePermissions,
  CurrentUser,
} from '@nx-tmp/auth';
import { User } from '../database/entities/user.entity';

@UseGuards(JwtAuthGuard, RbacGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @RequirePermissions('tasks:create')
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: User) {
    return this.tasksService.create(dto, user.id);
  }

  @Get()
  @RequirePermissions('tasks:read')
  findAll(
    @Query('organizationId') organizationId: string,
    @CurrentUser() user: User,
    @Query('status') status?: string,
    @Query('category') category?: string,
  ) {
    return this.tasksService.findAll(organizationId, user.id, {
      status,
      category,
    });
  }

  @Get(':id')
  @RequirePermissions('tasks:read')
  findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.tasksService.findOne(id, user.id);
  }

  @Put(':id')
  @RequirePermissions('tasks:update')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: User,
  ) {
    return this.tasksService.update(id, dto, user.id);
  }

  @Delete(':id')
  @RequirePermissions('tasks:delete')
  remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.tasksService.remove(id, user.id);
  }

  @Put('reorder/:organizationId')
  @RequirePermissions('tasks:update')
  reorder(
    @Param('organizationId') organizationId: string,
    @Body() dto: ReorderTasksDto,
    @CurrentUser() user: User,
  ) {
    return this.tasksService.reorder(organizationId, dto, user.id);
  }
}
