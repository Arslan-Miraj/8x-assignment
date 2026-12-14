import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthController } from './auth.controller.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { EmailCodeService } from './email-code.service.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { SmtpMailer } from './smtp-mailer.js';
import './auth.types.js';

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [AuthRepository, AuthService, JwtAuth, EmailCodeService, SmtpMailer],
})
export class AuthModule {}
