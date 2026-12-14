import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SmtpMailer } from './smtp-mailer.js';

const scryptAsync = promisify(scrypt);
const TEN_MINUTES = 10 * 60 * 1000;
const RESEND_WAIT = 30 * 1000;
const MAX_ATTEMPTS = 5;

@Injectable()
export class EmailCodeService {
  constructor(
    private readonly mail: SmtpMailer,
    private readonly prisma: PrismaService,
  ) {}

  async send(email: string, purpose: 'account' | 'password' = 'account') {
    const key = normalize(email);
    if (!this.mail.configured()) {
      throw new ServiceUnavailableException('Email delivery is not configured.');
    }
    const existing = await this.prisma.emailVerification.findUnique({ where: { email: key } });
    if (existing && Date.now() - existing.sentAt.getTime() < RESEND_WAIT) {
      throw new HttpException(
        'Wait a moment before sending another code.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const passwordReset = purpose === 'password';
    try {
      await this.mail.send({
        to: key,
        subject: passwordReset ? 'Your Shopfront password code' : 'Your Shopfront verification code',
        text: passwordReset
          ? `Your Shopfront password code is ${code}.\n\nIt expires in 10 minutes.`
          : `Your Shopfront verification code is ${code}.\n\nIt expires in 10 minutes.`,
      });
    } catch (error) {
      if (isMailLoginRejected(error)) {
        throw new ServiceUnavailableException(
          'Gmail rejected the mail login. Check the app password for this account.',
        );
      }
      throw error;
    }
    const salt = randomBytes(16).toString('hex');
    const now = new Date();
    const data = {
      codeHash: await hashCode(code, salt),
      salt,
      expiresAt: new Date(now.getTime() + TEN_MINUTES),
      sentAt: now,
      attempts: 0,
      verifiedAt: null,
    };
    await this.prisma.emailVerification.upsert({
      where: { email: key },
      create: { email: key, ...data },
      update: data,
    });
  }

  async verify(email: string, code: string) {
    const key = normalize(email);
    const pending = await this.prisma.emailVerification.findUnique({ where: { email: key } });
    if (!pending) {
      throw new BadRequestException('Send a new code.');
    }
    if (pending.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('That code has expired. Send a new one.');
    }
    if (pending.verifiedAt || !pending.codeHash) {
      throw new BadRequestException('That code is no longer valid. Send a new one.');
    }
    const matches = await codesMatch(code, pending.salt, pending.codeHash);
    if (!matches) {
      const attempts = pending.attempts + 1;
      await this.prisma.emailVerification.update({
        where: { email: key },
        data:
          attempts >= MAX_ATTEMPTS
            ? { attempts, codeHash: '', verifiedAt: null }
            : { attempts },
      });
      if (attempts >= MAX_ATTEMPTS) {
        throw new BadRequestException('That code is no longer valid. Send a new one.');
      }
      throw new BadRequestException('That code is wrong.');
    }
    await this.prisma.emailVerification.update({
      where: { email: key },
      data: { verifiedAt: new Date(), codeHash: '' },
    });
  }

  async assertVerified(
    email: string,
    message = 'Verify your email before creating an account.',
  ) {
    const pending = await this.prisma.emailVerification.findUnique({
      where: { email: normalize(email) },
    });
    if (!pending?.verifiedAt) {
      throw new BadRequestException(message);
    }
    if (pending.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('That code has expired. Send a new one.');
    }
  }

  async consume(email: string) {
    await this.prisma.emailVerification.deleteMany({ where: { email: normalize(email) } });
  }
}

function normalize(email: string) {
  return email.trim().toLowerCase();
}

async function hashCode(code: string, salt: string) {
  const hash = (await scryptAsync(code, salt, 32)) as Buffer;
  return hash.toString('hex');
}

async function codesMatch(code: string, salt: string, codeHash: string) {
  const given = Buffer.from(await hashCode(code, salt), 'hex');
  const expected = Buffer.from(codeHash, 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function isMailLoginRejected(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'EAUTH'
  );
}
