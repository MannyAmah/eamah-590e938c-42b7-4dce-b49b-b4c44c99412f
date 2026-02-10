import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from '../database/entities/task.entity';
import { Membership } from '../database/entities/membership.entity';
import {
  CreateTaskDto,
  UpdateTaskDto,
  ReorderTasksDto,
  Role,
  TaskStatus,
} from '@nx-tmp/data';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task) private readonly taskRepo: Repository<Task>,
    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,
  ) {}

  private async getMembershipOrThrow(organizationId: string, userId: string) {
    const membership = await this.membershipRepo.findOne({
      where: { userId, organizationId },
    });
    if (!membership) {
      throw new ForbiddenException('Not a member of this organization');
    }
    return membership;
  }

  async create(dto: CreateTaskDto, userId: string) {
    const membership = await this.getMembershipOrThrow(dto.organizationId, userId);
    if (membership.role === Role.VIEWER) {
      throw new ForbiddenException('Viewers cannot create tasks');
    }

    const maxOrder = await this.taskRepo
      .createQueryBuilder('t')
      .select('MAX(t.order)', 'max')
      .where('t.organizationId = :orgId', { orgId: dto.organizationId })
      .getRawOne();

    const task = this.taskRepo.create({
      organizationId: dto.organizationId,
      createdById: userId,
      title: dto.title,
      description: dto.description ?? null,
      category: dto.category,
      status: dto.status ?? TaskStatus.TODO,
      order: (maxOrder?.max ?? -1) + 1,
    });

    return this.taskRepo.save(task);
  }

  async findAll(
    organizationId: string,
    userId: string,
    filters?: { status?: string; category?: string },
  ) {
    // ✅ membership check only — viewers are allowed to READ all tasks in the org
    await this.getMembershipOrThrow(organizationId, userId);

    const qb = this.taskRepo
      .createQueryBuilder('t')
      .where('t.organizationId = :orgId', { orgId: organizationId })
      .orderBy('t.order', 'ASC');

    if (filters?.status) {
      qb.andWhere('t.status = :status', { status: filters.status });
    }
    if (filters?.category) {
      qb.andWhere('t.category = :category', { category: filters.category });
    }

    return qb.getMany();
  }

  async findOne(id: string, userId: string) {
    const task = await this.taskRepo.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');

    // ✅ viewers can READ any task in org as long as they are members
    await this.getMembershipOrThrow(task.organizationId, userId);

    return task;
  }

  async update(id: string, dto: UpdateTaskDto, userId: string) {
    const task = await this.findOne(id, userId);
    const membership = await this.getMembershipOrThrow(task.organizationId, userId);

    if (membership.role === Role.VIEWER) {
      throw new ForbiddenException('Viewers cannot update tasks');
    }

    const unsafe = dto as any;
    delete unsafe.organizationId;
    delete unsafe.createdById;
    delete unsafe.id;

    Object.assign(task, unsafe);
    return this.taskRepo.save(task);
  }

  async remove(id: string, userId: string) {
    const task = await this.findOne(id, userId);
    const membership = await this.getMembershipOrThrow(task.organizationId, userId);

    if (membership.role === Role.VIEWER) {
      throw new ForbiddenException('Viewers cannot delete tasks');
    }

    await this.taskRepo.remove(task);
    return { deleted: true };
  }

  async reorder(organizationId: string, dto: ReorderTasksDto, userId: string) {
    const membership = await this.getMembershipOrThrow(organizationId, userId);
    if (membership.role === Role.VIEWER) {
      throw new ForbiddenException('Viewers cannot reorder tasks');
    }

    const taskIds = Array.isArray(dto.taskIds) ? dto.taskIds : [];
    if (taskIds.length === 0) return { reordered: true };

    const found = await this.taskRepo
      .createQueryBuilder('t')
      .select(['t.id'])
      .where('t.organizationId = :orgId', { orgId: organizationId })
      .andWhere('t.id IN (:...ids)', { ids: taskIds })
      .getMany();

    if (found.length !== taskIds.length) {
      throw new ForbiddenException('One or more tasks do not belong to this organization');
    }

    await this.taskRepo.manager.transaction(async (em) => {
      for (let i = 0; i < taskIds.length; i++) {
        await em.update(Task, { id: taskIds[i], organizationId }, { order: i });
      }
    });

    return { reordered: true };
  }
}