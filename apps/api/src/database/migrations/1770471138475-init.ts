import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1770471138475 implements MigrationInterface {
    name = 'Init1770471138475'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "temporary_audit_logs" ("id" varchar PRIMARY KEY NOT NULL, "userId" varchar, "method" varchar(10) NOT NULL, "path" varchar(500) NOT NULL, "statusCode" integer NOT NULL, "organizationId" varchar, "timestamp" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`INSERT INTO "temporary_audit_logs"("id", "userId", "method", "path", "statusCode", "organizationId", "timestamp") SELECT "id", "userId", "method", "path", "statusCode", "organizationId", "timestamp" FROM "audit_logs"`);
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`ALTER TABLE "temporary_audit_logs" RENAME TO "audit_logs"`);
        await queryRunner.query(`CREATE INDEX "IDX_187d573e43b2c2aa3960df20b7" ON "memberships" ("userId") `);
        await queryRunner.query(`CREATE INDEX "IDX_98d23786d647f0ccf477b3b286" ON "memberships" ("organizationId") `);
        await queryRunner.query(`CREATE INDEX "IDX_65bf0f1c91acea1b3dcf5b98f1" ON "audit_logs" ("userId", "timestamp") `);
        await queryRunner.query(`CREATE INDEX "IDX_980252d6824a8fce75cf031363" ON "audit_logs" ("organizationId", "timestamp") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_980252d6824a8fce75cf031363"`);
        await queryRunner.query(`DROP INDEX "IDX_65bf0f1c91acea1b3dcf5b98f1"`);
        await queryRunner.query(`DROP INDEX "IDX_98d23786d647f0ccf477b3b286"`);
        await queryRunner.query(`DROP INDEX "IDX_187d573e43b2c2aa3960df20b7"`);
        await queryRunner.query(`ALTER TABLE "audit_logs" RENAME TO "temporary_audit_logs"`);
        await queryRunner.query(`CREATE TABLE "audit_logs" ("id" varchar PRIMARY KEY NOT NULL, "userId" varchar, "method" varchar(10) NOT NULL, "path" varchar(255) NOT NULL, "statusCode" integer NOT NULL, "organizationId" varchar, "timestamp" datetime NOT NULL DEFAULT (datetime('now')))`);
        await queryRunner.query(`INSERT INTO "audit_logs"("id", "userId", "method", "path", "statusCode", "organizationId", "timestamp") SELECT "id", "userId", "method", "path", "statusCode", "organizationId", "timestamp" FROM "temporary_audit_logs"`);
        await queryRunner.query(`DROP TABLE "temporary_audit_logs"`);
    }

}
