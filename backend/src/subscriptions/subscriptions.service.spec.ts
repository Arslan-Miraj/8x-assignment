import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SubscriptionsService } from './subscriptions.service.js';

describe('SubscriptionsService', () => {
  const prisma = {
    store: { findUnique: vi.fn() },
    plan: { upsert: vi.fn() },
    subscription: { update: vi.fn() },
  };
  const service = new SubscriptionsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the plan on the authenticated seller store', async () => {
    prisma.store.findUnique.mockResolvedValue({
      subscription: { status: 'active', plan: { name: 'Free', productLimit: 10 } },
    });

    await expect(service.getMine('user-1')).resolves.toEqual({
      planName: 'Free',
      status: 'active',
      productLimit: 10,
    });
    expect(prisma.store.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } }),
    );
  });

  it('does not read a subscription for a seller who has no store', async () => {
    prisma.store.findUnique.mockResolvedValue(null);

    await expect(service.getMine('user-2')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('sets the authenticated store plan to Pro without a charge', async () => {
    prisma.store.findUnique.mockResolvedValue({ id: 'store-1', subscription: { id: 'sub-1' } });
    prisma.plan.upsert.mockResolvedValue({ id: 'plan-pro', name: 'Pro', productLimit: null });
    prisma.subscription.update.mockResolvedValue({ id: 'sub-1' });

    await expect(service.select('user-1', { planName: 'Pro' })).resolves.toEqual({
      planName: 'Pro',
      status: 'active',
      productLimit: null,
    });
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { storeId: 'store-1' },
        data: expect.objectContaining({ planId: 'plan-pro', status: 'active' }),
      }),
    );
  });

  it('does not change a plan for a seller who has no store', async () => {
    prisma.store.findUnique.mockResolvedValue(null);

    await expect(service.select('user-2', { planName: 'Free' })).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.subscription.update).not.toHaveBeenCalled();
  });
});
