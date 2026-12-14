import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AnalyticsService } from './analytics.service.js';

function decimal(value: string) {
  return { toFixed: () => value };
}

describe('AnalyticsService', () => {
  const prisma = {
    store: { findUnique: vi.fn() },
    order: { findMany: vi.fn() },
    product: { findMany: vi.fn() },
  };
  const service = new AnalyticsService(prisma as unknown as PrismaService);
  const now = new Date('2026-12-13T15:00:00.000Z');

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.order.findMany.mockResolvedValue([]);
    prisma.product.findMany.mockResolvedValue([]);
  });

  it('reads only the authenticated seller store', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-a',
      subscription: { status: 'active', plan: { name: 'Pro' } },
    });
    prisma.order.findMany.mockResolvedValueOnce([
      {
        customerPhone: '+923001234567',
        status: 'delivered',
        total: decimal('850.00'),
        createdAt: new Date('2026-12-13T10:00:00.000Z'),
        items: [
          {
            productId: 'burger',
            productName: 'Classic Burger',
            quantity: 1,
            subtotal: decimal('850.00'),
          },
        ],
      },
    ]);

    const result = await service.get('user-1', { preset: 'today', bucket: 'day' }, now);

    expect(prisma.store.findUnique).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      select: {
        id: true,
        subscription: { select: { status: true, plan: { select: { name: true } } } },
      },
    });
    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ storeId: 'store-a' }),
      }),
    );
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { storeId: 'store-a', id: { in: ['burger'] } },
      }),
    );
    expect(result.kpis.revenue.value).toBe('850.00');
  });

  it('refuses sales analytics unless the subscription is active on Pro or Enterprise', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-a',
      subscription: { status: 'active', plan: { name: 'Free' } },
    });

    await expect(service.get('user-1', { preset: '7d', bucket: 'day' }, now)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.order.findMany).not.toHaveBeenCalled();

    prisma.store.findUnique.mockResolvedValue({
      id: 'store-a',
      subscription: { status: 'active', plan: { name: 'Enterprise' } },
    });
    await expect(service.get('user-1', { preset: 'today', bucket: 'day' }, now)).resolves.toMatchObject({
      kpis: { orders: { value: '0' } },
    });
  });

  it('does not query orders when the seller has no store', async () => {
    prisma.store.findUnique.mockResolvedValue(null);

    await expect(service.get('user-2', { preset: '7d', bucket: 'day' }, now)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.order.findMany).not.toHaveBeenCalled();
  });
});
