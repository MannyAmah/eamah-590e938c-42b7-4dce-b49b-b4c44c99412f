import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1770461633499 implements MigrationInterface {
    name = 'Init1770461633499'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "tasks" ("id" varchar PRIMARY KEY NOT NULL, "organizationId" varchar NOT NULL, "createdById" varchar NOT NULL, "title" varchar(200) NOT NULL, "description" text, "category" varchar(20) NOT NULL, "status" varchar(20) NOT NULL, "order" integer NOT NULL DEFAULT (0), "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE INDEX "IDX_067be4bd67747aa64451933929" ON "tasks" ("title") `);
        await queryRunner.query(`CREATE TABLE "organizations" ("id" varchar PRIMARY KEY NOT NULL, "name" varchar(120) NOT NULL, "parentId" varchar)`);
        await queryRunner.query(`CREATE INDEX "IDX_9b7ca6d30b94fef571cff87688" ON "organizations" ("name") `);
        await queryRunner.query(`CREATE TABLE "memberships" ("id" varchar PRIMARY KEY NOT NULL, "userId" varchar NOT NULL, "organizationId" varchar NOT NULL, "role" varchar(20) NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_64893eb3c6fcaeaaee71a4d0ae" ON "memberships" ("userId", "organizationId") `);
        await queryRunner.query(`CREATE TABLE "users" ("id" varchar PRIMARY KEY NOT NULL, "email" varchar(255) NOT NULL, "passwordHash" varchar(255) NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `);
        await queryRunner.query(`CREATE TABLE "permissions" ("id" varchar PRIMARY KEY NOT NULL, "key" varchar(80) NOT NULL)`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_017943867ed5ceef9c03edd974" ON "permissions" ("key") `);
        await queryRunner.query(`CREATE TABLE "role_permissions" ("id" varchar PRIMARY KEY NOT NULL, "role" varchar(20) NOT NULL, "permissionId" varchar NOT NULL)`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_960cb22301f2d35aac0448d668" ON "role_permissions" ("role", "permissionId") `);
        await queryRunner.query(`CREATE TABLE "audit_logs" ("id" varchar PRIMARY KEY NOT NULL, "userId" varchar, "method" varchar(10) NOT NULL, "path" varchar(255) NOT NULL, "statusCode" integer NOT NULL, "organizationId" varchar, "timestamp" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`DROP INDEX "IDX_067be4bd67747aa64451933929"`);
        await queryRunner.query(`CREATE TABLE "temporary_tasks" ("id" varchar PRIMARY KEY NOT NULL, "organizationId" varchar NOT NULL, "createdById" varchar NOT NULL, "title" varchar(200) NOT NULL, "description" text, "category" varchar(20) NOT NULL, "status" varchar(20) NOT NULL, "order" integer NOT NULL DEFAULT (0), "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_a9a5a9fada64fc56e2aaf2f9464" FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_660898d912c6e71107e9ef8f38d" FOREIGN KEY ("createdById") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_tasks"("id", "organizationId", "createdById", "title", "description", "category", "status", "order", "createdAt", "updatedAt") SELECT "id", "organizationId", "createdById", "title", "description", "category", "status", "order", "createdAt", "updatedAt" FROM "tasks"`);
        await queryRunner.query(`DROP TABLE "tasks"`);
        await queryRunner.query(`ALTER TABLE "temporary_tasks" RENAME TO "tasks"`);
        await queryRunner.query(`CREATE INDEX "IDX_067be4bd67747aa64451933929" ON "tasks" ("title") `);
        await queryRunner.query(`DROP INDEX "IDX_9b7ca6d30b94fef571cff87688"`);
        await queryRunner.query(`CREATE TABLE "temporary_organizations" ("id" varchar PRIMARY KEY NOT NULL, "name" varchar(120) NOT NULL, "parentId" varchar, CONSTRAINT "FK_b9e8b8e8d88eed668c3e6e69d3c" FOREIGN KEY ("parentId") REFERENCES "organizations" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_organizations"("id", "name", "parentId") SELECT "id", "name", "parentId" FROM "organizations"`);
        await queryRunner.query(`DROP TABLE "organizations"`);
        await queryRunner.query(`ALTER TABLE "temporary_organizations" RENAME TO "organizations"`);
        await queryRunner.query(`CREATE INDEX "IDX_9b7ca6d30b94fef571cff87688" ON "organizations" ("name") `);
        await queryRunner.query(`DROP INDEX "IDX_64893eb3c6fcaeaaee71a4d0ae"`);
        await queryRunner.query(`CREATE TABLE "temporary_memberships" ("id" varchar PRIMARY KEY NOT NULL, "userId" varchar NOT NULL, "organizationId" varchar NOT NULL, "role" varchar(20) NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_187d573e43b2c2aa3960df20b78" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_98d23786d647f0ccf477b3b2867" FOREIGN KEY ("organizationId") REFERENCES "organizations" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_memberships"("id", "userId", "organizationId", "role", "createdAt") SELECT "id", "userId", "organizationId", "role", "createdAt" FROM "memberships"`);
        await queryRunner.query(`DROP TABLE "memberships"`);
        await queryRunner.query(`ALTER TABLE "temporary_memberships" RENAME TO "memberships"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_64893eb3c6fcaeaaee71a4d0ae" ON "memberships" ("userId", "organizationId") `);
        await queryRunner.query(`DROP INDEX "IDX_960cb22301f2d35aac0448d668"`);
        await queryRunner.query(`CREATE TABLE "temporary_role_permissions" ("id" varchar PRIMARY KEY NOT NULL, "role" varchar(20) NOT NULL, "permissionId" varchar NOT NULL, CONSTRAINT "FK_06792d0c62ce6b0203c03643cdd" FOREIGN KEY ("permissionId") REFERENCES "permissions" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_role_permissions"("id", "role", "permissionId") SELECT "id", "role", "permissionId" FROM "role_permissions"`);
        await queryRunner.query(`DROP TABLE "role_permissions"`);
        await queryRunner.query(`ALTER TABLE "temporary_role_permissions" RENAME TO "role_permissions"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_960cb22301f2d35aac0448d668" ON "role_permissions" ("role", "permissionId") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_960cb22301f2d35aac0448d668"`);
        await queryRunner.query(`ALTER TABLE "role_permissions" RENAME TO "temporary_role_permissions"`);
        await queryRunner.query(`CREATE TABLE "role_permissions" ("id" varchar PRIMARY KEY NOT NULL, "role" varchar(20) NOT NULL, "permissionId" varchar NOT NULL)`);
        await queryRunner.query(`INSERT INTO "role_permissions"("id", "role", "permissionId") SELECT "id", "role", "permissionId" FROM "temporary_role_permissions"`);
        await queryRunner.query(`DROP TABLE "temporary_role_permissions"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_960cb22301f2d35aac0448d668" ON "role_permissions" ("role", "permissionId") `);
        await queryRunner.query(`DROP INDEX "IDX_64893eb3c6fcaeaaee71a4d0ae"`);
        await queryRunner.query(`ALTER TABLE "memberships" RENAME TO "temporary_memberships"`);
        await queryRunner.query(`CREATE TABLE "memberships" ("id" varchar PRIMARY KEY NOT NULL, "userId" varchar NOT NULL, "organizationId" varchar NOT NULL, "role" varchar(20) NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`INSERT INTO "memberships"("id", "userId", "organizationId", "role", "createdAt") SELECT "id", "userId", "organizationId", "role", "createdAt" FROM "temporary_memberships"`);
        await queryRunner.query(`DROP TABLE "temporary_memberships"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_64893eb3c6fcaeaaee71a4d0ae" ON "memberships" ("userId", "organizationId") `);
        await queryRunner.query(`DROP INDEX "IDX_9b7ca6d30b94fef571cff87688"`);
        await queryRunner.query(`ALTER TABLE "organizations" RENAME TO "temporary_organizations"`);
        await queryRunner.query(`CREATE TABLE "organizations" ("id" varchar PRIMARY KEY NOT NULL, "name" varchar(120) NOT NULL, "parentId" varchar)`);
        await queryRunner.query(`INSERT INTO "organizations"("id", "name", "parentId") SELECT "id", "name", "parentId" FROM "temporary_organizations"`);
        await queryRunner.query(`DROP TABLE "temporary_organizations"`);
        await queryRunner.query(`CREATE INDEX "IDX_9b7ca6d30b94fef571cff87688" ON "organizations" ("name") `);
        await queryRunner.query(`DROP INDEX "IDX_067be4bd67747aa64451933929"`);
        await queryRunner.query(`ALTER TABLE "tasks" RENAME TO "temporary_tasks"`);
        await queryRunner.query(`CREATE TABLE "tasks" ("id" varchar PRIMARY KEY NOT NULL, "organizationId" varchar NOT NULL, "createdById" varchar NOT NULL, "title" varchar(200) NOT NULL, "description" text, "category" varchar(20) NOT NULL, "status" varchar(20) NOT NULL, "order" integer NOT NULL DEFAULT (0), "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`INSERT INTO "tasks"("id", "organizationId", "createdById", "title", "description", "category", "status", "order", "createdAt", "updatedAt") SELECT "id", "organizationId", "createdById", "title", "description", "category", "status", "order", "createdAt", "updatedAt" FROM "temporary_tasks"`);
        await queryRunner.query(`DROP TABLE "temporary_tasks"`);
        await queryRunner.query(`CREATE INDEX "IDX_067be4bd67747aa64451933929" ON "tasks" ("title") `);
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`DROP INDEX "IDX_960cb22301f2d35aac0448d668"`);
        await queryRunner.query(`DROP TABLE "role_permissions"`);
        await queryRunner.query(`DROP INDEX "IDX_017943867ed5ceef9c03edd974"`);
        await queryRunner.query(`DROP TABLE "permissions"`);
        await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP INDEX "IDX_64893eb3c6fcaeaaee71a4d0ae"`);
        await queryRunner.query(`DROP TABLE "memberships"`);
        await queryRunner.query(`DROP INDEX "IDX_9b7ca6d30b94fef571cff87688"`);
        await queryRunner.query(`DROP TABLE "organizations"`);
        await queryRunner.query(`DROP INDEX "IDX_067be4bd67747aa64451933929"`);
        await queryRunner.query(`DROP TABLE "tasks"`);
    }

}
