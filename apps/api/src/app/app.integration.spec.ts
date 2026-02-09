import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import request from 'supertest';

import { AuthModule } from '../auth/auth.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { TasksModule } from '../tasks/tasks.module';
import { AuditModule } from '../audit/audit.module';
import { SeedModule } from '../seed/seed.module';

import { User } from '../database/entities/user.entity';
import { Organization } from '../database/entities/organization.entity';
import { Membership } from '../database/entities/membership.entity';
import { Permission } from '../database/entities/permission.entity';
import { RolePermission } from '../database/entities/role-permission.entity';
import { Task } from '../database/entities/task.entity';
import { AuditLog } from '../database/entities/audit-log.entity';

describe('API Integration Tests', () => {
  let app: INestApplication;
  let ownerToken: string;
  let viewerToken: string;
  let orgId: string;
  let ownerId: string;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [
            () => ({
              JWT_SECRET: 'test-secret-key-for-testing',
              JWT_EXPIRES_IN: '3600s',
            }),
          ],
        }),
        TypeOrmModule.forRoot({
          type: 'sqlite',
          database: ':memory:',
          entities: [
            User,
            Organization,
            Membership,
            Permission,
            RolePermission,
            Task,
            AuditLog,
          ],
          synchronize: true,
        }),
        AuthModule,
        OrganizationsModule,
        TasksModule,
        AuditModule,
        SeedModule,
      ],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    // Wait for seed to complete
    await new Promise((resolve) => setTimeout(resolve, 500));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth', () => {
    it('POST /api/auth/register — creates a new user with accessToken', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'owner@test.com', password: 'password123' })
        .expect(201);

      expect(res.body.accessToken).toBeDefined();
      expect(res.body.user.email).toBe('owner@test.com');
      expect(res.body.role).toBe('Owner');
      ownerToken = res.body.accessToken;
      ownerId = res.body.user.id;
    });

    it('POST /api/auth/register — rejects duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'owner@test.com', password: 'password123' })
        .expect(400);
    });

    it('POST /api/auth/login — authenticates valid user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'owner@test.com', password: 'password123' })
        .expect(200);

      expect(res.body.accessToken).toBeDefined();
    });

    it('POST /api/auth/login — rejects invalid password', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'owner@test.com', password: 'wrongpass' })
        .expect(401);
    });

    it('POST /api/auth/register — validates input (short password)', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'bad@test.com', password: 'short' })
        .expect(400);
    });

    it('registers a second user (viewer)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'viewer@test.com', password: 'password123' })
        .expect(201);

      expect(res.body.accessToken).toBeDefined();
    });
  });

  describe('Organizations', () => {
    it('POST /api/organizations — creates org (user becomes Owner)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Test Org' })
        .expect(201);

      expect(res.body.name).toBe('Test Org');
      orgId = res.body.id;
    });

    it('GET /api/organizations — lists user orgs', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/organizations')
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);

      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });

    it('rejects unauthenticated access', async () => {
      await request(app.getHttpServer())
        .get('/api/organizations')
        .expect(401);
    });

    it('POST /api/organizations/:id/members — adds viewer member', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/organizations/${orgId}/members`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ email: 'viewer@test.com', password: 'password123', role: 'Viewer' })
        .expect(201);

      expect(res.body.role).toBe('Viewer');
    });
  });

  describe('Tasks (RBAC)', () => {
    let taskId: string;

    // Viewer must login to get a fresh token (their register token is for their own org)
    beforeAll(async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'viewer@test.com', password: 'password123' })
        .expect(200);
      viewerToken = res.body.accessToken;
    });

    it('POST /api/tasks — Owner can create task', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/tasks')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          organizationId: orgId,
          title: 'Test Task',
          category: 'Work',
        })
        .expect(201);

      expect(res.body.title).toBe('Test Task');
      taskId = res.body.id;
    });

    it('GET /api/tasks — Owner can list all tasks', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/tasks')
        .set('Authorization', `Bearer ${ownerToken}`)
        .query({ organizationId: orgId })
        .expect(200);

      expect(res.body.length).toBe(1);
    });

    it('GET /api/tasks — Viewer can list tasks (own only)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/tasks')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ organizationId: orgId })
        .expect(200);

      // Viewer sees no tasks (they didn't create any)
      expect(res.body.length).toBe(0);
    });

    it('PUT /api/tasks/:id — Owner can update task', async () => {
      const res = await request(app.getHttpServer())
        .put(`/api/tasks/${taskId}?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ title: 'Updated Task', status: 'InProgress' })
        .expect(200);

      expect(res.body.title).toBe('Updated Task');
      expect(res.body.status).toBe('InProgress');
    });

    it('DELETE /api/tasks/:id — Viewer cannot delete tasks', async () => {
      await request(app.getHttpServer())
        .delete(`/api/tasks/${taskId}?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);
    });

    it('DELETE /api/tasks/:id — Owner can delete task', async () => {
      await request(app.getHttpServer())
        .delete(`/api/tasks/${taskId}?organizationId=${orgId}`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .expect(200);
    });
  });

  describe('Audit Log', () => {
    it('GET /api/audit-log — Owner can view audit log', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/audit-log')
        .set('Authorization', `Bearer ${ownerToken}`)
        .query({ organizationId: orgId })
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('GET /api/audit-log — Viewer cannot view audit log', async () => {
      await request(app.getHttpServer())
        .get('/api/audit-log')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ organizationId: orgId })
        .expect(403);
    });

    it('DELETE /api/audit-log — Viewer cannot clear audit log', async () => {
      await request(app.getHttpServer())
        .delete('/api/audit-log')
        .set('Authorization', `Bearer ${viewerToken}`)
        .query({ organizationId: orgId })
        .expect(403);
    });

    it('DELETE /api/audit-log — Owner can clear audit log', async () => {
      const res = await request(app.getHttpServer())
        .delete('/api/audit-log')
        .set('Authorization', `Bearer ${ownerToken}`)
        .query({ organizationId: orgId })
        .expect(200);

      expect(res.body.deleted).toBeDefined();
      expect(typeof res.body.deleted).toBe('number');
    });
  });
});
