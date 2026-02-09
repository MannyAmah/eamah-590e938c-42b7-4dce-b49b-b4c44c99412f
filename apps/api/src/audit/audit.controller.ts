import { Controller, Delete, Get, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import {
  JwtAuthGuard,
  RbacGuard,
  RequirePermissions,
} from '@nx-tmp/auth';

@UseGuards(JwtAuthGuard, RbacGuard)
@Controller('audit-log')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermissions('audit:read')
  findAll(
    @Query('organizationId') organizationId: string,
    @Query('limit') limit: string,
    @Query('offset') offset: string,
  ) {
    return this.auditService.findAll(
      organizationId,
      limit ? parseInt(limit, 10) : 50,
      offset ? parseInt(offset, 10) : 0,
    );
  }

  @Delete()
  @RequirePermissions('organization:manage')
  clearAll(@Query('organizationId') organizationId: string) {
    return this.auditService.clearAll(organizationId);
  }
}
