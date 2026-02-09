//apps/api/src/auth/auth.service.ts
// apps/api/src/auth/auth.service.ts

import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';

import { LoginDto, RegisterDto, VerifyDto } from '@nx-tmp/data';
import { User } from '../database/entities/user.entity';
import { Organization } from '../database/entities/organization.entity';
import { Membership } from '../database/entities/membership.entity';
import { Role } from '../database/entities/rbac.types';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.usersRepo.findOne({ where: { email } });
    if (existing) throw new BadRequestException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    // raw token (returned) + hashed token stored
    const rawToken = this.makeToken();
    const tokenHash = this.sha256(rawToken);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 mins

    const user = this.usersRepo.create({
      email,
      passwordHash,
      isVerified: true,
      verificationTokenHash: tokenHash,
      verificationTokenExpiresAt: expiresAt,
    });

    await this.usersRepo.save(user);

    // 🔥 FIX: Attach user to existing root organization
    const rootOrg = await this.orgRepo.findOne({
      where: { parentId: null },
    });

    if (!rootOrg) {
      throw new Error(
        'Root organization not found. Ensure it is seeded before registration.',
      );
    }

    // 🔥 FIX: Assign Viewer role by default
    const membership = this.membershipRepo.create({
      userId: user.id,
      organizationId: rootOrg.id,
      role: Role.VIEWER,
    });

    await this.membershipRepo.save(membership);

    // Auto-login: sign a JWT so the user can start immediately
    const payload = {
      sub: user.id,
      email: user.email,
      orgId: rootOrg.id,
      role: membership.role,
    };
    const accessToken = await this.jwt.signAsync(payload);

    return {
      message: 'Registered successfully.',
      accessToken,
      user: { id: user.id, email: user.email },
      org: { id: rootOrg.id, name: rootOrg.name },
      role: membership.role,
      verificationToken: rawToken, // for demo (no email infra)
      verificationTokenExpiresAt: expiresAt.toISOString(),
    };
  }

  async verify(dto: VerifyDto) {
    const raw = dto.token.trim();
    const tokenHash = this.sha256(raw);

    const user = await this.usersRepo.findOne({
      where: { verificationTokenHash: tokenHash },
    });
    if (!user) throw new BadRequestException('Invalid verification token');

    const exp = user.verificationTokenExpiresAt;
    if (!exp || exp.getTime() < Date.now()) {
      throw new BadRequestException('Verification token expired');
    }

    user.isVerified = true;
    user.verificationTokenHash = null;
    user.verificationTokenExpiresAt = null;

    await this.usersRepo.save(user);

    return { message: 'Account verified. You can now login.' };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const user = await this.usersRepo.findOne({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const membership = await this.membershipRepo.findOne({
      where: { userId: user.id },
    });

    const payload = {
      sub: user.id,
      email: user.email,
      orgId: membership?.organizationId ?? null,
      role: membership?.role ?? null,
    };

    const accessToken = await this.jwt.signAsync(payload);

    return {
      accessToken,
      user: { id: user.id, email: user.email },
      orgId: payload.orgId,
      role: payload.role,
    };
  }

  private makeToken(): string {
    return crypto.randomBytes(24).toString('hex'); // 48 chars
  }

  private sha256(value: string): string {
    return crypto.createHash('sha256').update(value).digest('hex');
  }
}