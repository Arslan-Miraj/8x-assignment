import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Prisma } from '../generated/prisma/client.js';
import { AuthRepository } from './auth.repository.js';
import { EmailCodeService } from './email-code.service.js';
import type { LoginInput, RegisterInput, ResetPasswordInput } from './auth.schemas.js';
import type { AuthUser } from './auth.types.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: AuthRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly emailCodes: EmailCodeService,
  ) {}

  async register(input: RegisterInput) {
    if (await this.users.exists(input.email)) {
      throw new ConflictException('Email is already registered');
    }
    await this.emailCodes.assertVerified(input.email);
    const passwordHash = await this.passwordHasher.hash(input.password);
    try {
      const user = await this.users.create({
        name: input.name,
        email: input.email,
        passwordHash,
        emailVerifiedAt: new Date(),
      });
      await this.emailCodes.consume(input.email);
      return this.issue(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async sendPasswordCode(email: string) {
    if (!(await this.users.exists(email))) {
      throw new BadRequestException('No account uses that email.');
    }
    await this.emailCodes.send(email, 'password');
  }

  async resetPassword(input: ResetPasswordInput) {
    const found = await this.users.findCredentials(input.email);
    if (!found) {
      throw new BadRequestException('No account uses that email.');
    }
    await this.emailCodes.assertVerified(
      input.email,
      'Verify your email before changing the password.',
    );
    const passwordHash = await this.passwordHasher.hash(input.password);
    await this.users.updatePasswordHash(found.user.id, passwordHash);
    await this.emailCodes.consume(input.email);
    return this.issue(found.user);
  }

  async login(input: LoginInput) {
    const user = await this.verify(input.email, input.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issue(user);
  }

  /** The user, or null when the email or the password is wrong. */
  async verify(email: string, password: string): Promise<AuthUser | null> {
    const found = await this.users.findCredentials(email);
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) return null;
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
    }
    return found.user;
  }

  private async issue(user: AuthUser) {
    const issued = await this.tokens.issue(user.id, { method: 'password' });
    return {
      accessToken: issued.accessToken,
      expiresIn: issued.expiresIn,
      user,
    };
  }
}
