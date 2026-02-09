import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

import { AuthService } from './auth.service';
import { User } from '../database/entities/user.entity';
import { Organization } from '../database/entities/organization.entity';
import { Membership } from '../database/entities/membership.entity';
import { Role } from '../database/entities/rbac.types';

describe('AuthService', () => {
  let service: AuthService;

  const mockUsersRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockOrgRepo = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockMembershipRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockJwt = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUsersRepo },
        { provide: getRepositoryToken(Organization), useValue: mockOrgRepo },
        { provide: getRepositoryToken(Membership), useValue: mockMembershipRepo },
        { provide: JwtService, useValue: mockJwt },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerDto = { email: 'Test@Example.com', password: 'password123' };

    it('should create a new user, organization, and membership with accessToken', async () => {
      mockUsersRepo.findOne.mockResolvedValue(null); // no existing user
      mockUsersRepo.create.mockReturnValue({ id: 'user-1', email: 'test@example.com' });
      mockUsersRepo.save.mockImplementation((u: any) => Promise.resolve({ ...u, id: 'user-1' }));
      mockOrgRepo.create.mockReturnValue({ name: "test's Org", parentId: null });
      mockOrgRepo.save.mockImplementation((o: any) => Promise.resolve({ ...o, id: 'org-1' }));
      mockMembershipRepo.create.mockReturnValue({ userId: 'user-1', organizationId: 'org-1', role: Role.OWNER });
      mockMembershipRepo.save.mockResolvedValue({});
      mockJwt.signAsync.mockResolvedValue('jwt-register-token');

      const result = await service.register(registerDto);

      expect(result.user.email).toBe('test@example.com');
      expect(result.role).toBe(Role.OWNER);
      expect(result.accessToken).toBe('jwt-register-token');
      expect(result.verificationToken).toBeDefined();
      expect(mockUsersRepo.findOne).toHaveBeenCalledWith({ where: { email: 'test@example.com' } });
      expect(mockUsersRepo.save).toHaveBeenCalled();
      expect(mockOrgRepo.save).toHaveBeenCalled();
      expect(mockMembershipRepo.save).toHaveBeenCalled();
    });

    it('should normalize email to lowercase', async () => {
      mockUsersRepo.findOne.mockResolvedValue(null);
      mockUsersRepo.create.mockReturnValue({ id: 'user-1', email: 'test@example.com' });
      mockUsersRepo.save.mockImplementation((u: any) => Promise.resolve({ ...u, id: 'user-1' }));
      mockOrgRepo.create.mockReturnValue({ name: "test's Org" });
      mockOrgRepo.save.mockImplementation((o: any) => Promise.resolve({ ...o, id: 'org-1' }));
      mockMembershipRepo.create.mockReturnValue({ userId: 'user-1', organizationId: 'org-1', role: Role.OWNER });
      mockMembershipRepo.save.mockResolvedValue({});
      mockJwt.signAsync.mockResolvedValue('jwt-token');

      await service.register({ email: '  USER@EXAMPLE.COM  ', password: 'password123' });

      expect(mockUsersRepo.findOne).toHaveBeenCalledWith({ where: { email: 'user@example.com' } });
    });

    it('should throw BadRequestException if email already in use', async () => {
      mockUsersRepo.findOne.mockResolvedValue({ id: 'existing-user' });

      await expect(service.register(registerDto)).rejects.toThrow(BadRequestException);
      await expect(service.register(registerDto)).rejects.toThrow('Email already in use');
    });

    it('should hash the password with bcrypt', async () => {
      mockUsersRepo.findOne.mockResolvedValue(null);
      mockUsersRepo.create.mockReturnValue({ id: 'user-1', email: 'test@example.com' });
      mockUsersRepo.save.mockImplementation((u: any) => Promise.resolve({ ...u, id: 'user-1' }));
      mockOrgRepo.create.mockReturnValue({ name: "test's Org" });
      mockOrgRepo.save.mockImplementation((o: any) => Promise.resolve({ ...o, id: 'org-1' }));
      mockMembershipRepo.create.mockReturnValue({ userId: 'user-1', organizationId: 'org-1', role: Role.OWNER });
      mockMembershipRepo.save.mockResolvedValue({});

      await service.register(registerDto);

      const createCall = mockUsersRepo.create.mock.calls[0][0];
      expect(createCall.passwordHash).toBeDefined();
      // Verify it's a bcrypt hash (starts with $2a$ or $2b$)
      expect(createCall.passwordHash).toMatch(/^\$2[ab]\$/);
    });
  });

  describe('verify', () => {
    it('should verify a user with a valid token', async () => {
      const futureDate = new Date(Date.now() + 60000);
      const mockUser = {
        id: 'user-1',
        isVerified: false,
        verificationTokenExpiresAt: futureDate,
        verificationTokenHash: 'some-hash',
      };

      mockUsersRepo.findOne.mockResolvedValue(mockUser);
      mockUsersRepo.save.mockResolvedValue({});

      const result = await service.verify({ token: 'some-raw-token' });

      expect(result.message).toBe('Account verified. You can now login.');
      expect(mockUser.isVerified).toBe(true);
      expect(mockUser.verificationTokenHash).toBeNull();
      expect(mockUser.verificationTokenExpiresAt).toBeNull();
    });

    it('should throw BadRequestException for invalid token', async () => {
      mockUsersRepo.findOne.mockResolvedValue(null);

      await expect(service.verify({ token: 'bad-token' })).rejects.toThrow(BadRequestException);
      await expect(service.verify({ token: 'bad-token' })).rejects.toThrow('Invalid verification token');
    });

    it('should throw BadRequestException for expired token', async () => {
      const pastDate = new Date(Date.now() - 60000);
      mockUsersRepo.findOne.mockResolvedValue({
        id: 'user-1',
        verificationTokenExpiresAt: pastDate,
      });

      await expect(service.verify({ token: 'expired-token' })).rejects.toThrow('Verification token expired');
    });
  });

  describe('login', () => {
    const loginDto = { email: 'test@example.com', password: 'password123' };

    it('should return accessToken and user info on valid login', async () => {
      const passwordHash = await bcrypt.hash('password123', 4); // low rounds for speed
      const mockUser = { id: 'user-1', email: 'test@example.com', passwordHash };

      mockUsersRepo.findOne.mockResolvedValue(mockUser);
      mockMembershipRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        organizationId: 'org-1',
        role: Role.OWNER,
      });
      mockJwt.signAsync.mockResolvedValue('jwt-token-123');

      const result = await service.login(loginDto);

      expect(result.accessToken).toBe('jwt-token-123');
      expect(result.user.email).toBe('test@example.com');
      expect(result.orgId).toBe('org-1');
      expect(result.role).toBe(Role.OWNER);
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      mockUsersRepo.findOne.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
      await expect(service.login(loginDto)).rejects.toThrow('Invalid credentials');
    });

    it('should throw UnauthorizedException for wrong password', async () => {
      const passwordHash = await bcrypt.hash('different-password', 4);
      mockUsersRepo.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        passwordHash,
      });

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should normalize email to lowercase on login', async () => {
      const passwordHash = await bcrypt.hash('password123', 4);
      mockUsersRepo.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        passwordHash,
      });
      mockMembershipRepo.findOne.mockResolvedValue({ organizationId: 'org-1', role: Role.ADMIN });
      mockJwt.signAsync.mockResolvedValue('jwt-token');

      await service.login({ email: '  TEST@EXAMPLE.COM  ', password: 'password123' });

      expect(mockUsersRepo.findOne).toHaveBeenCalledWith({ where: { email: 'test@example.com' } });
    });

    it('should include JWT payload with sub, email, orgId, and role', async () => {
      const passwordHash = await bcrypt.hash('password123', 4);
      mockUsersRepo.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        passwordHash,
      });
      mockMembershipRepo.findOne.mockResolvedValue({
        organizationId: 'org-1',
        role: Role.ADMIN,
      });
      mockJwt.signAsync.mockResolvedValue('jwt-token');

      await service.login(loginDto);

      expect(mockJwt.signAsync).toHaveBeenCalledWith({
        sub: 'user-1',
        email: 'test@example.com',
        orgId: 'org-1',
        role: Role.ADMIN,
      });
    });

    it('should handle user with no membership', async () => {
      const passwordHash = await bcrypt.hash('password123', 4);
      mockUsersRepo.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
        passwordHash,
      });
      mockMembershipRepo.findOne.mockResolvedValue(null);
      mockJwt.signAsync.mockResolvedValue('jwt-token');

      const result = await service.login(loginDto);

      expect(result.orgId).toBeNull();
      expect(result.role).toBeNull();
    });
  });
});
