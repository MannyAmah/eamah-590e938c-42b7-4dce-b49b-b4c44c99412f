import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Organization } from '../database/entities/organization.entity';
import { Membership } from '../database/entities/membership.entity';
import { User } from '../database/entities/user.entity';
import { CreateOrganizationDto, AddMemberDto, Role } from '@nx-tmp/data';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
    @InjectRepository(Membership)
    private readonly membershipRepo: Repository<Membership>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async create(dto: CreateOrganizationDto, userId: string) {
    // Enforce 2-level hierarchy
    if (dto.parentId) {
      const parent = await this.orgRepo.findOne({ where: { id: dto.parentId } });
      if (!parent) throw new NotFoundException('Parent organization not found');
      if (parent.parentId) {
        throw new ForbiddenException('Cannot nest more than 2 levels deep');
      }
    }

    const org = this.orgRepo.create({
      name: dto.name,
      parentId: dto.parentId ?? null,
    });
    await this.orgRepo.save(org);

    // Creator becomes Owner
    const membership = this.membershipRepo.create({
      userId,
      organizationId: org.id,
      role: Role.OWNER,
    });
    await this.membershipRepo.save(membership);

    return org;
  }

  async findAllForUser(userId: string) {
    return this.orgRepo
      .createQueryBuilder('org')
      .innerJoin('org.memberships', 'm', 'm.userId = :userId', { userId })
      .getMany();
  }

  async addMember(
    organizationId: string,
    dto: AddMemberDto,
    requestingUserId: string,
  ) {
    const requesterMembership = await this.membershipRepo.findOne({
      where: { userId: requestingUserId, organizationId },
    });

    if (
      !requesterMembership ||
      (requesterMembership.role !== Role.OWNER &&
        requesterMembership.role !== Role.ADMIN)
    ) {
      throw new ForbiddenException('Only Owner or Admin can add members');
    }

    // Only Owner can add Admins
    if (dto.role === Role.ADMIN && requesterMembership.role !== Role.OWNER) {
      throw new ForbiddenException('Only Owner can assign Admin role');
    }

    // Cannot add another Owner
    if (dto.role === Role.OWNER) {
      throw new ForbiddenException('Cannot assign Owner role');
    }

    // Find user by email, or create if not exists
    const email = dto.email.trim().toLowerCase();
    let user = await this.userRepo.findOne({ where: { email } });

    if (!user) {
      const passwordHash = await bcrypt.hash(dto.password, 12);
      user = this.userRepo.create({
        email,
        passwordHash,
        isVerified: true,
        verificationTokenHash: null,
        verificationTokenExpiresAt: null,
      });
      await this.userRepo.save(user);
    }

    const existing = await this.membershipRepo.findOne({
      where: { userId: user.id, organizationId },
    });
    if (existing) throw new ConflictException('User is already a member');

    const membership = this.membershipRepo.create({
      userId: user.id,
      organizationId,
      role: dto.role,
    });

    await this.membershipRepo.save(membership);

    return { userId: user.id, email: user.email, role: dto.role };
  }

  async getMembers(organizationId: string, requestingUserId: string) {
    // RBAC: only Owner/Admin can see member list
    const requesterMembership = await this.membershipRepo.findOne({
      where: { userId: requestingUserId, organizationId },
    });

    if (!requesterMembership) {
      throw new ForbiddenException('Not a member of this organization');
    }

    if (
      requesterMembership.role !== Role.OWNER &&
      requesterMembership.role !== Role.ADMIN
    ) {
      throw new ForbiddenException('Only Owner or Admin can view members');
    }

    const memberships = await this.membershipRepo.find({
      where: { organizationId },
      relations: ['user'],
    });

    return memberships.map((m) => ({
      userId: m.userId,
      email: m.user.email,
      role: m.role,
    }));
  }
}
