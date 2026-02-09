//apps/api/src/seed/seed.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Permission } from '../database/entities/permission.entity';
import { RolePermission } from '../database/entities/role-permission.entity';
import { User } from '../database/entities/user.entity';
import { Organization } from '../database/entities/organization.entity';
import { Membership } from '../database/entities/membership.entity';
import { Role } from '@nx-tmp/data';

const PERMISSION_KEYS = [
  'tasks:create',
  'tasks:read',
  'tasks:update',
  'tasks:delete',
  'audit:read',
  'organization:manage',
];

/**
 * Role-permission matrix:
 *
 * Owner  → tasks:create, tasks:read, tasks:update, tasks:delete, audit:read
 * Admin  → tasks:create, tasks:read, tasks:update, tasks:delete, audit:read
 * Viewer → tasks:read
 */
const ROLE_PERMISSIONS: Record<string, string[]> = {
  [Role.OWNER]: [
    'tasks:create',
    'tasks:read',
    'tasks:update',
    'tasks:delete',
    'audit:read',
    'organization:manage',
  ],
  [Role.ADMIN]: [
    'tasks:create',
    'tasks:read',
    'tasks:update',
    'tasks:delete',
    'audit:read',
  ],
  [Role.VIEWER]: [
    'tasks:read',
  ],
};

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepo: Repository<RolePermission>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,
  ) {}

  async onModuleInit() {
    await this.seedPermissions();
    await this.seedOwnerAccount();
  }

  private async seedPermissions() {
    // Upsert permissions
    for (const key of PERMISSION_KEYS) {
      const exists = await this.permissionRepo.findOne({ where: { key } });
      if (!exists) {
        await this.permissionRepo.save(this.permissionRepo.create({ key }));
        this.logger.log(`Seeded permission: ${key}`);
      }
    }

    // Upsert role-permissions
    for (const [role, keys] of Object.entries(ROLE_PERMISSIONS)) {
      for (const key of keys) {
        const permission = await this.permissionRepo.findOne({
          where: { key },
        });
        if (!permission) continue;

        const exists = await this.rolePermissionRepo.findOne({
          where: { role: role as Role, permissionId: permission.id },
        });
        if (!exists) {
          await this.rolePermissionRepo.save(
            this.rolePermissionRepo.create({
              role: role as Role,
              permissionId: permission.id,
            }),
          );
          this.logger.log(`Seeded role-permission: ${role} → ${key}`);
        }
      }
    }

    this.logger.log('Permission seed complete');
  }

  private async seedOwnerAccount() {
    const email = 'emmaamah23@gmail.com';

    // Skip if owner already exists
    const existing = await this.userRepo.findOne({ where: { email } });
    if (existing) {
      this.logger.log('Owner account already exists, skipping');
      return;
    }

    // Create owner user (pre-verified)
    const passwordHash = await bcrypt.hash('owner@123', 12);
    const user = this.userRepo.create({
      email,
      passwordHash,
      isVerified: true,
      verificationTokenHash: null,
      verificationTokenExpiresAt: null,
    });
    await this.userRepo.save(user);
    this.logger.log(`Seeded owner user: ${email}`);

    // Create default organization
    const org = this.orgRepo.create({
      name: "Owner's Organization",
      parentId: null,
    });
    await this.orgRepo.save(org);
    this.logger.log(`Seeded organization: ${org.name}`);

    // Create Owner membership
    const membership = this.membershipRepo.create({
      userId: user.id,
      organizationId: org.id,
      role: Role.OWNER,
    });
    await this.membershipRepo.save(membership);
    this.logger.log('Seeded Owner membership');

    this.logger.log('Owner account seed complete');
  }
}
