// apps/api/src/database/entities/audit-log.entity.ts
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('audit_logs')
@Index(['organizationId', 'timestamp'])
@Index(['userId', 'timestamp'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  userId!: string | null;

  @Column({ type: 'varchar', length: 10 })
  method!: string;

  // Increased to avoid truncation
  @Column({ type: 'varchar', length: 500 })
  path!: string;

  // SQLite accepts 'integer' reliably
  @Column({ type: 'integer' })
  statusCode!: number;

  @Column({ type: 'uuid', nullable: true })
  organizationId!: string | null;

  @CreateDateColumn({ type: 'datetime' })
  timestamp!: Date;
}