// apps/api/src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule, JwtModuleOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

import { User } from '../database/entities/user.entity';
import { Organization } from '../database/entities/organization.entity';
import { Membership } from '../database/entities/membership.entity';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([User, Organization, Membership]),
    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService): JwtModuleOptions => {
        const secret =
          config.get<string>('JWT_SECRET') ?? 'dev-only-secret-change-me';
        const rawExp = config.get<string>('JWT_EXPIRES_IN') ?? '1h';

        // allow "3600" or "1h" etc; cast for strict typing compatibility
        const expiresIn = (/^\d+$/.test(rawExp) ? Number(rawExp) : rawExp) as any;

        return { secret, signOptions: { expiresIn } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}