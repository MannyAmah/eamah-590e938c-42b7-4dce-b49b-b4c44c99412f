import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TasksService } from './tasks.service';
import { Task } from '../database/entities/task.entity';
import { Membership } from '../database/entities/membership.entity';
import { Role, TaskStatus, TaskCategory } from '@nx-tmp/data';

describe('TasksService', () => {
  let service: TasksService;

  const mockTaskRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
    manager: { transaction: jest.fn() },
  };

  const mockMembershipRepo = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getRepositoryToken(Task), useValue: mockTaskRepo },
        { provide: getRepositoryToken(Membership), useValue: mockMembershipRepo },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createDto = {
      organizationId: 'org-1',
      title: 'Test Task',
      category: TaskCategory.WORK,
    };

    it('should create a task for an Owner', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.OWNER,
      });

      const qb = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({ max: 2 }),
      };
      mockTaskRepo.createQueryBuilder.mockReturnValue(qb);

      const newTask = { id: 'task-1', ...createDto, order: 3, status: TaskStatus.TODO };
      mockTaskRepo.create.mockReturnValue(newTask);
      mockTaskRepo.save.mockResolvedValue(newTask);

      const result = await service.create(createDto, 'user-1');

      expect(result).toEqual(newTask);
      expect(mockTaskRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Test Task',
          order: 3,
          status: TaskStatus.TODO,
        }),
      );
    });

    it('should create a task for an Admin', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.ADMIN,
      });

      const qb = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({ max: null }),
      };
      mockTaskRepo.createQueryBuilder.mockReturnValue(qb);

      const newTask = { id: 'task-1', ...createDto, order: 0, status: TaskStatus.TODO };
      mockTaskRepo.create.mockReturnValue(newTask);
      mockTaskRepo.save.mockResolvedValue(newTask);

      const result = await service.create(createDto, 'user-1');

      expect(result).toEqual(newTask);
    });

    it('should throw ForbiddenException if Viewer tries to create', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.VIEWER,
      });

      await expect(service.create(createDto, 'user-1')).rejects.toThrow(ForbiddenException);
      await expect(service.create(createDto, 'user-1')).rejects.toThrow('Viewers cannot create tasks');
    });

    it('should throw ForbiddenException if user is not a member', async () => {
      mockMembershipRepo.findOne.mockResolvedValue(null);

      await expect(service.create(createDto, 'user-1')).rejects.toThrow(ForbiddenException);
      await expect(service.create(createDto, 'user-1')).rejects.toThrow('Not a member of this organization');
    });
  });

  describe('findAll', () => {
    it('should return all org tasks for Owner', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.OWNER,
      });

      const tasks = [{ id: 't1' }, { id: 't2' }];
      const qb = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(tasks),
      };
      mockTaskRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findAll('org-1', 'user-1');

      expect(result).toEqual(tasks);
      // Owner should NOT have the userId filter applied
      expect(qb.andWhere).not.toHaveBeenCalledWith(
        't.createdById = :userId',
        expect.anything(),
      );
    });

    it('should filter tasks to own for Viewer', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.VIEWER,
      });

      const qb = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      mockTaskRepo.createQueryBuilder.mockReturnValue(qb);

      await service.findAll('org-1', 'user-1');

      // Viewer should have the createdById filter
      expect(qb.andWhere).toHaveBeenCalledWith('t.createdById = :userId', { userId: 'user-1' });
    });

    it('should apply status and category filters', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.ADMIN,
      });

      const qb = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      mockTaskRepo.createQueryBuilder.mockReturnValue(qb);

      await service.findAll('org-1', 'user-1', { status: 'Todo', category: 'Work' });

      expect(qb.andWhere).toHaveBeenCalledWith('t.status = :status', { status: 'Todo' });
      expect(qb.andWhere).toHaveBeenCalledWith('t.category = :category', { category: 'Work' });
    });
  });

  describe('findOne', () => {
    it('should return a task for an Owner', async () => {
      const task = { id: 'task-1', organizationId: 'org-1', createdById: 'user-2' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.OWNER,
      });

      const result = await service.findOne('task-1', 'user-1');
      expect(result).toEqual(task);
    });

    it('should throw NotFoundException if task does not exist', async () => {
      mockTaskRepo.findOne.mockResolvedValue(null);

      await expect(service.findOne('nonexistent', 'user-1')).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if Viewer tries to see another users task', async () => {
      const task = { id: 'task-1', organizationId: 'org-1', createdById: 'user-other' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.VIEWER,
      });

      await expect(service.findOne('task-1', 'user-1')).rejects.toThrow(ForbiddenException);
    });

    it('should allow Viewer to see their own task', async () => {
      const task = { id: 'task-1', organizationId: 'org-1', createdById: 'user-1' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.VIEWER,
      });

      const result = await service.findOne('task-1', 'user-1');
      expect(result).toEqual(task);
    });
  });

  describe('update', () => {
    it('should update a task for an Owner', async () => {
      const task = { id: 'task-1', organizationId: 'org-1', createdById: 'user-1', title: 'Old' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.OWNER,
      });
      mockTaskRepo.save.mockImplementation((t: any) => Promise.resolve(t));

      const result = await service.update('task-1', { title: 'New Title' }, 'user-1');

      expect(result.title).toBe('New Title');
    });

    it('should throw ForbiddenException if Viewer tries to update', async () => {
      const task = { id: 'task-1', organizationId: 'org-1', createdById: 'user-1' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.VIEWER,
      });

      await expect(service.update('task-1', { title: 'X' }, 'user-1')).rejects.toThrow(
        'Viewers cannot update tasks',
      );
    });

    it('should strip unsafe fields from the update DTO', async () => {
      const task = { id: 'task-1', organizationId: 'org-1', createdById: 'user-1', title: 'Old' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.OWNER,
      });
      mockTaskRepo.save.mockImplementation((t: any) => Promise.resolve(t));

      await service.update(
        'task-1',
        { title: 'Safe', organizationId: 'hacked', createdById: 'hacked' } as any,
        'user-1',
      );

      // After stripping, organizationId and createdById should remain unchanged
      expect(task.organizationId).toBe('org-1');
      expect(task.createdById).toBe('user-1');
    });
  });

  describe('remove', () => {
    it('should delete a task for an Owner', async () => {
      const task = { id: 'task-1', organizationId: 'org-1', createdById: 'user-1' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.OWNER,
      });
      mockTaskRepo.remove.mockResolvedValue(task);

      const result = await service.remove('task-1', 'user-1');

      expect(result).toEqual({ deleted: true });
      expect(mockTaskRepo.remove).toHaveBeenCalledWith(task);
    });

    it('should throw ForbiddenException if Viewer tries to delete', async () => {
      const task = { id: 'task-1', organizationId: 'org-1', createdById: 'user-1' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.VIEWER,
      });

      await expect(service.remove('task-1', 'user-1')).rejects.toThrow(
        'Viewers cannot delete tasks',
      );
    });
  });

  describe('reorder', () => {
    it('should throw ForbiddenException if Viewer tries to reorder', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.VIEWER,
      });

      await expect(
        service.reorder('org-1', { taskIds: ['t1'] }, 'user-1'),
      ).rejects.toThrow('Viewers cannot reorder tasks');
    });

    it('should return success for empty taskIds', async () => {
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.ADMIN,
      });

      const result = await service.reorder('org-1', { taskIds: [] }, 'user-1');
      expect(result).toEqual({ reordered: true });
    });
  });
});
