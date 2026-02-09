import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { AuditLog } from './entities/audit-log.entity';
import { Membership } from './entities/membership.entity';
import { Organization } from './entities/organization.entity';
import { Permission } from './entities/permission.entity';
import { RolePermission } from './entities/role-permission.entity';
import { Task } from './entities/task.entity';
import { User } from './entities/user.entity';
import { join } from 'path';

export function createTypeOrmOptions(): TypeOrmModuleOptions {
  const dbType = process.env.DB_TYPE ?? 'sqlite';
  const dbPath = process.env.DB_PATH ?? join(process.cwd(), 'data', 'dev.db');

  if (dbType !== 'sqlite') {
    throw new Error(
      `Unsupported DB_TYPE "${dbType}". Use "sqlite" for this assessment setup.`,
    );
  }

  return {
    type: 'sqlite',
    database: dbPath,

    entities: [User, Organization, Membership, Permission, RolePermission, Task, AuditLog],

    synchronize: true,

    migrationsRun: false,

    logging: ['error', 'warn'],
  };
}