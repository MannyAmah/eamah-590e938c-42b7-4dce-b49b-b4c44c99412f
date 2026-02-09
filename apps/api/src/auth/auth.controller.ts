// apps/api/src/auth/auth.controller.ts
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto, VerifyDto } from '@nx-tmp/data';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Register a new account.
   * Recommended return shape (AuthService):
   * - in DEV: include verificationToken for easy testing
   * - in PROD: do NOT return token; send via email/sms instead
   */
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  /**
   * Verify account using a verification token.
   * After verification, user can login.
   */
  @Post('verify')
  verify(@Body() dto: VerifyDto) {
    return this.authService.verify(dto);
  }

  /**
   * Login and receive JWT access token.
   * Should fail if user is not verified.
   */
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
