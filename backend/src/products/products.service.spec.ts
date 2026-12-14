import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { productBodySchema } from './products.schemas.js';
import { ProductsService } from './products.service.js';

const body = {
  name: 'Classic Burger',
  description: 'Smash patty',
  collectionId: '11111111-1111-4111-8111-111111111111',
  imageUrls: ['https://cdn.example/burger.jpg'],
  isAvailable: true,
  price: '850',
  variants: [{ name: 'Regular', price: '850', isAvailable: true, sortOrder: 0 }],
  groups: [],
};

describe('ProductsService', () => {
  const prisma = {
    store: { findUnique: vi.fn() },
    collection: { findFirst: vi.fn() },
    subscription: { findUnique: vi.fn() },
    product: {
      count: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      delete: vi.fn(),
    },
  };
  const service = new ProductsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.store.findUnique.mockResolvedValue({ id: 'store-1', isPublished: true });
    prisma.collection.findFirst.mockResolvedValue({ id: body.collectionId });
    prisma.subscription.findUnique.mockResolvedValue({ plan: { productLimit: 10 } });
    prisma.product.count.mockResolvedValue(0);
    prisma.product.create.mockResolvedValue(savedRow());
  });

  it('publishes a product for the authenticated seller store', async () => {
    const created = await service.create('user-1', productBodySchema.parse(body));

    expect(created.isPublished).toBe(true);
    expect(created.imageUrls).toEqual(['https://cdn.example/burger.jpg']);
    expect(prisma.store.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } }),
    );
    expect(prisma.collection.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: body.collectionId, storeId: 'store-1' } }),
    );
    expect(prisma.product.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: 'Classic Burger',
          isPublished: true,
          store: { connect: { id: 'store-1' } },
        }),
      }),
    );
  });

  it('rejects another published product when the plan limit is reached', async () => {
    prisma.product.count.mockResolvedValue(10);

    await expect(service.create('user-1', productBodySchema.parse(body))).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.product.create).not.toHaveBeenCalled();
  });

  it('accepts a product that has a base price and no variants', () => {
    const parsed = productBodySchema.safeParse({ ...body, variants: [] });
    expect(parsed.success).toBe(true);
  });

  it('rejects a product image that is not an uploaded address', () => {
    const parsed = productBodySchema.safeParse({
      ...body,
      imageUrls: ['not-a-url'],
    });
    expect(parsed.success).toBe(false);
  });

  it('lists only published products for a published store', async () => {
    prisma.product.findMany.mockResolvedValue([
      {
        ...publicRow(),
        isAvailable: true,
      },
    ]);

    const page = await service.listPublic('cheesy-bites');
    expect(page.items).toEqual([
      expect.objectContaining({ name: 'Classic Burger', price: '850.00' }),
    ]);
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { storeId: 'store-1', isPublished: true },
      }),
    );

    prisma.store.findUnique.mockResolvedValue({ id: 'store-1', isPublished: false });
    await expect(service.listPublic('cheesy-bites')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not delete a product from another store', async () => {
    prisma.product.findFirst.mockResolvedValue(null);

    await expect(service.remove('user-2', '22222222-2222-4222-8222-222222222222')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.product.delete).not.toHaveBeenCalled();
  });
});

function savedRow() {
  const now = new Date('2026-12-13T10:00:00.000Z');
  return {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Classic Burger',
    slug: 'classic-burger',
    description: 'Smash patty',
    collectionId: body.collectionId,
    price: new Prisma.Decimal('850.00'),
    isPublished: true,
    isAvailable: true,
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
    images: [{ imageUrl: 'https://cdn.example/burger.jpg', position: 0 }],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Regular',
        price: new Prisma.Decimal('850.00'),
        isAvailable: true,
        sortOrder: 0,
      },
    ],
    groups: [],
  };
}

function publicRow() {
  return {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Classic Burger',
    description: 'Smash patty',
    collectionId: body.collectionId,
    price: new Prisma.Decimal('850.00'),
    isAvailable: true,
    images: [{ imageUrl: 'https://cdn.example/burger.jpg', position: 0 }],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Regular',
        price: new Prisma.Decimal('850.00'),
        isAvailable: true,
        sortOrder: 0,
      },
    ],
    groups: [],
    store: { slug: 'cheesy-bites' },
  };
}
