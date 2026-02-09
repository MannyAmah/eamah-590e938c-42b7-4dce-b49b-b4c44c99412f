import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;
}

/**
 * Used for account verification step (register -> verify -> login)
 */
export class VerifyDto {
  @IsString()
  @MinLength(10)
  token!: string;
}

