import { HttpException, ServiceUnavailableException } from '@nestjs/common';
import { EmailCodeService } from './email-code.service.js';
import { SmtpMailer } from './smtp-mailer.js';
import { PrismaService } from '../prisma/prisma.service.js';

type Row = {
  email: string;
  codeHash: string;
  salt: string;
  expiresAt: Date;
  sentAt: Date;
  attempts: number;
  verifiedAt: Date | null;
};

describe('EmailCodeService', () => {
  const sent: { to: string; text: string }[] = [];
  const rows = new Map<string, Row>();
  const mail = {
    configured: vi.fn(() => true),
    send: vi.fn(async (message: { to: string; text: string }) => {
      sent.push(message);
    }),
  };
  const prisma = {
    emailVerification: {
      findUnique: vi.fn(async ({ where }: { where: { email: string } }) => rows.get(where.email) ?? null),
      upsert: vi.fn(async ({ where, create, update }: {
        where: { email: string };
        create: Row;
        update: Omit<Row, 'email'>;
      }) => {
        const next = rows.has(where.email)
          ? { email: where.email, ...update }
          : create;
        rows.set(where.email, next);
        return next;
      }),
      update: vi.fn(async ({ where, data }: {
        where: { email: string };
        data: Partial<Row>;
      }) => {
        const current = rows.get(where.email);
        if (!current) throw new Error('missing verification');
        const next = { ...current, ...data };
        rows.set(where.email, next);
        return next;
      }),
      deleteMany: vi.fn(async ({ where }: { where: { email: string } }) => {
        const count = rows.delete(where.email) ? 1 : 0;
        return { count };
      }),
    },
  };
  const service = new EmailCodeService(
    mail as unknown as SmtpMailer,
    prisma as unknown as PrismaService,
  );

  beforeEach(() => {
    sent.length = 0;
    rows.clear();
    vi.clearAllMocks();
    mail.configured.mockReturnValue(true);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T08:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('emails a 6-digit code, stores only a hash, and accepts that code once', async () => {
    await service.send('Seller@Shop.test');
    const code = sent[0]?.text.match(/\d{6}/)?.[0] ?? '';
    const stored = rows.get('seller@shop.test');

    expect(sent[0]?.to).toBe('seller@shop.test');
    expect(code).toMatch(/^\d{6}$/);
    expect(stored?.codeHash).toEqual(expect.any(String));
    expect(stored?.codeHash).not.toBe(code);
    expect(stored?.salt).not.toBe(code);

    await service.verify('seller@shop.test', code);
    expect(rows.get('seller@shop.test')?.verifiedAt).toBeInstanceOf(Date);
    expect(rows.get('seller@shop.test')?.codeHash).toBe('');
    await expect(service.verify('seller@shop.test', code)).rejects.toThrow(
      'That code is no longer valid. Send a new one.',
    );
  });

  it('rejects a wrong code and an expired code', async () => {
    await service.send('seller@shop.test');
    const code = sent[0]?.text.match(/\d{6}/)?.[0] ?? '';
    const wrong = code === '000000' ? '000001' : '000000';

    await expect(service.verify('seller@shop.test', wrong)).rejects.toThrow('That code is wrong.');

    vi.setSystemTime(new Date('2026-12-13T08:11:00.000Z'));
    await expect(service.verify('seller@shop.test', code)).rejects.toThrow(
      'That code has expired. Send a new one.',
    );
  });

  it('invalidates the code after five wrong attempts', async () => {
    await service.send('seller@shop.test');
    const code = sent[0]?.text.match(/\d{6}/)?.[0] ?? '';
    const wrong = code === '111111' ? '222222' : '111111';

    for (let attempt = 0; attempt < 4; attempt += 1) {
      await expect(service.verify('seller@shop.test', wrong)).rejects.toThrow('That code is wrong.');
    }
    await expect(service.verify('seller@shop.test', wrong)).rejects.toThrow(
      'That code is no longer valid. Send a new one.',
    );
    await expect(service.verify('seller@shop.test', code)).rejects.toThrow(
      'That code is no longer valid. Send a new one.',
    );
  });

  it('waits 30 seconds before sending another code', async () => {
    await service.send('seller@shop.test');

    await expect(service.send('seller@shop.test')).rejects.toSatisfy((error: unknown) => {
      return error instanceof HttpException && error.getStatus() === 429;
    });

    vi.setSystemTime(new Date('2026-12-13T08:00:30.000Z'));
    await service.send('seller@shop.test');
    expect(sent).toHaveLength(2);
  });

  it('does not send when email delivery is not configured', async () => {
    mail.configured.mockReturnValue(false);

    await expect(service.send('seller@shop.test')).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(mail.send).not.toHaveBeenCalled();
    expect(rows.size).toBe(0);
  });
});
