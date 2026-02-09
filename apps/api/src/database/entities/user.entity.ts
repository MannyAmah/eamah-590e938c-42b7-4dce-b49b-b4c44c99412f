import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Membership } from './membership.entity';
import { Task } from './task.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  email!: string;

  // store ONLY hash (real auth later)
  @Column({ type: 'varchar', length: 255 })
  passwordHash!: string;

  // account verification
  @Column({ default: false })
  isVerified!: boolean;

  // store only hash of the verification token (not the raw token)
  @Column({ type: 'text', nullable: true })
  verificationTokenHash!: string | null;

  // token expiry time
  @Column({ type: 'datetime', nullable: true })
  verificationTokenExpiresAt!: Date | null;

  @OneToMany(() => Membership, (m) => m.user)
  memberships!: Membership[];

  @OneToMany(() => Task, (t) => t.createdBy)
  createdTasks!: Task[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
