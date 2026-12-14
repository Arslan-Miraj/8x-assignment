import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CustomersService } from './customers.service.js';

describe('CustomersService', () => {
  const prisma = {
    store: { findUnique: vi.fn() },
    customer: { findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    order: { findMany: vi.fn() },
  };
  const service = new CustomersService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not list customers for a seller who has no store', async () => {
    prisma.store.findUnique.mockResolvedValue(null);

    await expect(service.list('user-2')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.customer.findMany).not.toHaveBeenCalled();
  });

  it('refuses the list on the Free plan', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-1',
      subscription: { status: 'active', plan: { name: 'Free' } },
    });

    await expect(service.list('user-1')).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.customer.findMany).not.toHaveBeenCalled();
  });

  it('counts orders that share a WhatsApp number', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-1',
      subscription: { status: 'active', plan: { name: 'Pro' } },
    });
    prisma.customer.findMany.mockResolvedValue([
      {
        id: 'customer-1',
        name: 'Sana Ali',
        whatsappNumber: '03259854427',
        phoneKey: '923259854427',
        address: 'SA Gardens',
        createdAt: new Date('2026-12-14T00:00:00.000Z'),
      },
    ]);
    prisma.order.findMany.mockResolvedValue([
      { customerPhone: '03259854427' },
      { customerPhone: '+92 325 9854427' },
    ]);

    await expect(service.list('user-1')).resolves.toEqual({
      items: [
        {
          id: 'customer-1',
          name: 'Sana Ali',
          whatsappNumber: '03259854427',
          address: 'SA Gardens',
          orderCount: 2,
          createdAt: '2026-12-14T00:00:00.000Z',
        },
      ],
    });
    expect(prisma.customer.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { storeId: 'store-1' } }),
    );
    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { storeId: 'store-1' } }),
    );
  });

  it('returns only the authenticated store customer for that phone', async () => {
    prisma.store.findUnique.mockResolvedValue({ id: 'store-1' });
    prisma.customer.findUnique.mockResolvedValue({
      id: 'customer-1',
      name: 'Sana Ali',
      whatsappNumber: '03259854427',
      address: 'SA Gardens',
    });

    await expect(service.findByPhone('user-1', '0325-985-4427')).resolves.toEqual({
      id: 'customer-1',
      name: 'Sana Ali',
      whatsappNumber: '03259854427',
      address: 'SA Gardens',
    });
    expect(prisma.customer.findUnique).toHaveBeenCalledWith({
      where: { storeId_phoneKey: { storeId: 'store-1', phoneKey: '923259854427' } },
    });
  });

  it('does not find a phone that belongs to another store', async () => {
    prisma.store.findUnique.mockResolvedValue({ id: 'store-2' });
    prisma.customer.findUnique.mockResolvedValue(null);

    await expect(service.findByPhone('user-2', '03259854427')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.customer.findUnique).toHaveBeenCalledWith({
      where: { storeId_phoneKey: { storeId: 'store-2', phoneKey: '923259854427' } },
    });
  });

  it('rejects a phone with no digits', async () => {
    prisma.store.findUnique.mockResolvedValue({ id: 'store-1' });

    await expect(service.findByPhone('user-1', '---')).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.customer.findUnique).not.toHaveBeenCalled();
  });

  it('adds a customer only to the authenticated store', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-2',
      subscription: { status: 'active', plan: { name: 'Pro' } },
    });
    prisma.customer.create.mockResolvedValue({
      id: 'customer-2',
      name: 'Sana Ali',
      whatsappNumber: '03259854427',
      address: 'SA Gardens',
    });

    await expect(
      service.create('user-2', {
        name: 'Sana Ali',
        whatsappNumber: '03259854427',
        address: 'SA Gardens',
      }),
    ).resolves.toEqual({
      id: 'customer-2',
      name: 'Sana Ali',
      whatsappNumber: '03259854427',
      address: 'SA Gardens',
      orderCount: 0,
    });
    expect(prisma.customer.create).toHaveBeenCalledWith({
      data: {
        storeId: 'store-2',
        name: 'Sana Ali',
        whatsappNumber: '03259854427',
        phoneKey: '923259854427',
        address: 'SA Gardens',
      },
    });
  });

  it('refuses a manual customer on the Free plan', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-1',
      subscription: { status: 'active', plan: { name: 'Free' } },
    });

    await expect(
      service.create('user-1', {
        name: 'Sana Ali',
        whatsappNumber: '03259854427',
        address: 'SA Gardens',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.customer.create).not.toHaveBeenCalled();
  });

  it('rejects a duplicate WhatsApp number', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-1',
      subscription: { status: 'active', plan: { name: 'Enterprise' } },
    });
    prisma.customer.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      service.create('user-1', {
        name: 'Sana Ali',
        whatsappNumber: '03259854427',
        address: 'SA Gardens',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('updates a customer only in the authenticated store', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-1',
      subscription: { status: 'active', plan: { name: 'Pro' } },
    });
    prisma.customer.findFirst.mockResolvedValue({ id: 'customer-1' });
    prisma.customer.update.mockResolvedValue({
      id: 'customer-1',
      name: 'Sana Khan',
      whatsappNumber: '03001234567',
      phoneKey: '923001234567',
      address: 'Gulberg',
    });
    prisma.order.findMany.mockResolvedValue([{ customerPhone: '03001234567' }]);

    await expect(
      service.update('user-1', 'customer-1', {
        name: 'Sana Khan',
        whatsappNumber: '03001234567',
        address: 'Gulberg',
      }),
    ).resolves.toEqual({
      id: 'customer-1',
      name: 'Sana Khan',
      whatsappNumber: '03001234567',
      address: 'Gulberg',
      orderCount: 1,
    });
    expect(prisma.customer.findFirst).toHaveBeenCalledWith({
      where: { id: 'customer-1', storeId: 'store-1' },
      select: { id: true },
    });
    expect(prisma.customer.update).toHaveBeenCalledWith({
      where: { id: 'customer-1' },
      data: {
        name: 'Sana Khan',
        whatsappNumber: '03001234567',
        phoneKey: '923001234567',
        address: 'Gulberg',
      },
    });
  });

  it('does not update a customer from another store', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-2',
      subscription: { status: 'active', plan: { name: 'Pro' } },
    });
    prisma.customer.findFirst.mockResolvedValue(null);

    await expect(
      service.update('user-2', 'customer-1', {
        name: 'Sana Khan',
        whatsappNumber: '03001234567',
        address: 'Gulberg',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.customer.update).not.toHaveBeenCalled();
  });

  it('refuses a customer edit on the Free plan', async () => {
    prisma.store.findUnique.mockResolvedValue({
      id: 'store-1',
      subscription: { status: 'active', plan: { name: 'Free' } },
    });

    await expect(
      service.update('user-1', 'customer-1', {
        name: 'Sana Khan',
        whatsappNumber: '03001234567',
        address: 'Gulberg',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.customer.findFirst).not.toHaveBeenCalled();
  });
});
