import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { EmailCodeService } from './email-code.service.js';
import {
  emailCodeSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailCodeSchema,
  type EmailCodeInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type VerifyEmailCodeInput,
} from './auth.schemas.js';
import type { AuthUser } from './auth.types.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly emailCodes: EmailCodeService,
  ) {}

  @Public()
  @Post('register')
  register(@Body({ schema: registerSchema }) body: RegisterInput) {
    return this.auth.register(body);
  }

  @Public()
  @Post('email-code')
  @HttpCode(204)
  sendEmailCode(@Body({ schema: emailCodeSchema }) body: EmailCodeInput) {
    return this.emailCodes.send(body.email);
  }

  @Public()
  @Post('email-code/verify')
  @HttpCode(204)
  verifyEmailCode(@Body({ schema: verifyEmailCodeSchema }) body: VerifyEmailCodeInput) {
    return this.emailCodes.verify(body.email, body.code);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: loginSchema }) body: LoginInput) {
    return this.auth.login(body);
  }

  @Public()
  @Post('password-code')
  @HttpCode(204)
  sendPasswordCode(@Body({ schema: emailCodeSchema }) body: EmailCodeInput) {
    return this.auth.sendPasswordCode(body.email);
  }

  @Public()
  @Post('password')
  @HttpCode(200)
  resetPassword(@Body({ schema: resetPasswordSchema }) body: ResetPasswordInput) {
    return this.auth.resetPassword(body);
  }

  @Get('me')
  @ApiBearerAuth()
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
