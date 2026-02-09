// apps/api/src/organizations/organizations.controller.ts
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto, AddMemberDto } from '@nx-tmp/data';
import { JwtAuthGuard, CurrentUser } from '@nx-tmp/auth';
import { User } from '../database/entities/user.entity';

@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly orgService: OrganizationsService) {}

  @Post()
  create(@Body() dto: CreateOrganizationDto, @CurrentUser() user: User) {
    return this.orgService.create(dto, user.id);
  }

  @Get()
  findAll(@CurrentUser() user: User) {
    return this.orgService.findAllForUser(user.id);
  }

  @Post(':organizationId/members')
  addMember(
    @Param('organizationId') organizationId: string,
    @Body() dto: AddMemberDto,
    @CurrentUser() user: User,
  ) {
    return this.orgService.addMember(organizationId, dto, user.id);
  }

  @Get(':organizationId/members')
  getMembers(
    @Param('organizationId') organizationId: string,
    @CurrentUser() user: User,
  ) {
    return this.orgService.getMembers(organizationId, user.id);
  }
}