// apps/api/src/audit/audit.service.ts
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../database/entities/audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  async findAll(organizationId: string, limit = 50, offset = 0) {
    if (!organizationId) {
      throw new BadRequestException('organizationId is required');
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    return this.auditRepo
      .createQueryBuilder('log')
      .where('log.organizationId = :orgId', { orgId: organizationId })
      .orderBy('log.timestamp', 'DESC')
      .take(safeLimit)
      .skip(safeOffset)
      .getMany();
  }

  async clearAll(organizationId: string) {
    if (!organizationId) {
      throw new BadRequestException('organizationId is required');
    }

    const result = await this.auditRepo.delete({ organizationId });
    return { deleted: result.affected ?? 0 };
  }
}