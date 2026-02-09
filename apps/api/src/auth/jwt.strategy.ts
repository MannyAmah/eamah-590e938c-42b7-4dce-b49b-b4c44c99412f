// apps/api/src/auth/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

type JwtPayload = {
  sub: string;
  email: string;
  orgId?: string | null;
  role?: string | null;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') ?? 'dev-only-secret-change-me',
    });
  }

  validate(payload: JwtPayload) {
    // becomes req.user
    return {
      id: payload.sub, // ✅ IMPORTANT: must be `id`
      email: payload.email,
      orgId: payload.orgId ?? null,
      role: payload.role ?? null,
    };
  }
}