import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { DatabaseModule } from '../database/database.module';
import { AuthModule } from '../auth/auth.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { TasksModule } from '../tasks/tasks.module';
import { AuditModule } from '../audit/audit.module';
import { SeedModule } from '../seed/seed.module';
import { UsersModule } from '../users/users.module'; 
import { RbacModule } from '../rbac/rbac.module'; 

import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    AuthModule,
    OrganizationsModule,
    TasksModule,
    AuditModule,
    SeedModule,
    UsersModule, 
    RbacModule, 
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}