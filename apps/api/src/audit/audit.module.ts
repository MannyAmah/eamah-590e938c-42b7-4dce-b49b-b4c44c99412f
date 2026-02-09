import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

import { AuditLog } from '../database/entities/audit-log.entity';
import { Membership } from '../database/entities/membership.entity';
import { RolePermission } from '../database/entities/role-permission.entity';

import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';
import { AuditInterceptor } from './audit.interceptor';
import { AuditExceptionFilter } from './audit-exception.filter';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog, Membership, RolePermission])],
  controllers: [AuditController],
  providers: [
    AuditService,

    // must be resolvable providers for useExisting
    AuditInterceptor,
    AuditExceptionFilter,

    { provide: APP_INTERCEPTOR, useExisting: AuditInterceptor },
    { provide: APP_FILTER, useExisting: AuditExceptionFilter },
  ],
})
export class AuditModule {}