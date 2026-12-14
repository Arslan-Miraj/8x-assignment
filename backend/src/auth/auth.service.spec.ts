import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Prisma } from '../generated/prisma/client.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { EmailCodeService } from './email-code.service.js';
import type { AuthUser } from './auth.types.js';

const user: AuthUser = {
  id: 'user-1',
  name: 'Ayesha',
  email: 'ayesha@shop.test',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('AuthService', () => {
  const hasher = new PasswordHasher({ logN: 10 });
  const users = {
    create: vi.fn(),
    exists: vi.fn(),
    findCredentials: vi.fn(),
    findById: vi.fn(),
    updatePasswordHash: vi.fn(),
  };
  const emailCodes = {
    assertVerified: vi.fn(),
    consume: vi.fn(),
    send: vi.fn(),
  };
  const tokens = {
    issue: vi.fn().mockResolvedValue({ accessToken: 'token', expiresIn: 900 }),
  };
  const service = new AuthService(
    users as unknown as AuthRepository,
    hasher,
    tokens as unknown as TokenService,
    emailCodes as unknown as EmailCodeService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    users.exists.mockResolvedValue(false);
    emailCodes.assertVerified.mockResolvedValue(undefined);
    emailCodes.consume.mockResolvedValue(undefined);
    emailCodes.send.mockResolvedValue(undefined);
    tokens.issue.mockResolvedValue({ accessToken: 'token', expiresIn: 900 });
  });

  it('registers a verified seller and returns a token without the password hash', async () => {
    users.exists.mockResolvedValue(false);
    users.create.mockResolvedValue(user);

    const result = await service.register({
      name: 'Ayesha',
      email: 'ayesha@shop.test',
      password: 'password123',
    });

    expect(result.accessToken).toBe('token');
    expect(result.user).toEqual(user);
    expect(result).not.toHaveProperty('passwordHash');
    expect(emailCodes.assertVerified).toHaveBeenCalledWith('ayesha@shop.test');
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Ayesha',
        email: 'ayesha@shop.test',
        passwordHash: expect.any(String),
        emailVerifiedAt: expect.any(Date),
      }),
    );
    expect(users.create.mock.calls[0]?.[0].passwordHash).not.toBe('password123');
    expect(emailCodes.consume).toHaveBeenCalledWith('ayesha@shop.test');
  });

  it('rejects registration before the email is verified', async () => {
    users.exists.mockResolvedValue(false);
    emailCodes.assertVerified.mockRejectedValue(
      new BadRequestException('Verify your email before creating an account.'),
    );

    await expect(
      service.register({
        name: 'Ayesha',
        email: 'ayesha@shop.test',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(users.create).not.toHaveBeenCalled();
  });

  it('rejects a duplicate email', async () => {
    users.exists.mockResolvedValue(true);

    await expect(
      service.register({
        name: 'Ayesha',
        email: 'ayesha@shop.test',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(users.create).not.toHaveBeenCalled();
  });

  it('maps a concurrent duplicate email to a conflict', async () => {
    users.exists.mockResolvedValue(false);
    users.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
      }),
    );

    await expect(
      service.register({
        name: 'Ayesha',
        email: 'ayesha@shop.test',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(emailCodes.consume).not.toHaveBeenCalled();
  });

  it('rejects an unknown email and a wrong password the same way', async () => {
    users.findCredentials.mockResolvedValue(null);
    await expect(
      service.login({ email: 'missing@shop.test', password: 'password123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    const passwordHash = await hasher.hash('password123');
    users.findCredentials.mockResolvedValue({ user, passwordHash });
    await expect(
      service.login({ email: user.email, password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('sends a password code only for an existing account', async () => {
    users.exists.mockResolvedValue(false);
    await expect(service.sendPasswordCode('missing@shop.test')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(emailCodes.send).not.toHaveBeenCalled();

    users.exists.mockResolvedValue(true);
    await service.sendPasswordCode('ayesha@shop.test');
    expect(emailCodes.send).toHaveBeenCalledWith('ayesha@shop.test', 'password');
  });

  it('replaces the password after the email code is verified', async () => {
    users.findCredentials.mockResolvedValue({ user, passwordHash: 'old-hash' });

    const result = await service.resetPassword({
      email: 'ayesha@shop.test',
      password: 'new-password',
    });

    expect(result.accessToken).toBe('token');
    expect(result.user).toEqual(user);
    const nextHash = users.updatePasswordHash.mock.calls[0]?.[1];
    expect(nextHash).toEqual(expect.any(String));
    expect(nextHash).not.toBe('new-password');
    expect(users.updatePasswordHash).toHaveBeenCalledWith('user-1', nextHash);
    expect(emailCodes.consume).toHaveBeenCalledWith('ayesha@shop.test');
  });

  it('does not change the password before the code is verified', async () => {
    users.findCredentials.mockResolvedValue({ user, passwordHash: 'old-hash' });
    emailCodes.assertVerified.mockRejectedValue(
      new BadRequestException('Verify your email before changing the password.'),
    );

    await expect(
      service.resetPassword({ email: 'ayesha@shop.test', password: 'new-password' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(users.updatePasswordHash).not.toHaveBeenCalled();
    expect(emailCodes.consume).not.toHaveBeenCalled();
  });

  it('logs in with the right password', async () => {
    const passwordHash = await hasher.hash('password123');
    users.findCredentials.mockResolvedValue({ user, passwordHash });

    const result = await service.login({ email: user.email, password: 'password123' });

    expect(result.user).toEqual(user);
    expect(result.accessToken).toBe('token');
  });
});
