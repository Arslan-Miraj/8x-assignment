import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

export async function markEmailVerified(prisma: PrismaService, email: string) {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await prisma.emailVerification.upsert({
    where: { email },
    create: {
      email,
      codeHash: '',
      salt: '',
      expiresAt,
      sentAt: new Date(),
      attempts: 0,
      verifiedAt: new Date(),
    },
    update: {
      verifiedAt: new Date(),
      expiresAt,
      codeHash: '',
    },
  });
}

export function registerSeller(
  app: INestApplication<App>,
  prisma: PrismaService,
  input: { name: string; email: string; password: string },
) {
  return markEmailVerified(prisma, input.email).then(() =>
    request(app.getHttpServer()).post('/api/v1/auth/register').send(input),
  );
}
