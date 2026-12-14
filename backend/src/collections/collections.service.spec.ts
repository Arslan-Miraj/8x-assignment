import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { CollectionsService } from './collections.service.js';
import { collectionSlug } from './collections.schemas.js';

const row = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Burgers',
  slug: 'burgers',
  description: null,
  imageUrl: null,
  parentId: null,
  sortOrder: 0,
  isActive: true,
  createdAt: new Date('2026-12-12T10:00:00.000Z'),
  updatedAt: new Date('2026-12-12T10:00:00.000Z'),
};

describe('collectionSlug', () => {
  it('builds a store slug from the name', () => {
    expect(collectionSlug(' Cheese Burgers! ')).toBe('cheese-burgers');
    expect(collectionSlug('!!!')).toBe('');
  });
});

describe('CollectionsService', () => {
  const prisma = {
    store: { findUnique: vi.fn() },
    collection: {
      count: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const service = new CollectionsService(prisma as never);

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.store.findUnique.mockResolvedValue({ id: 'store-1' });
  });

  it('returns an empty page when no store exists', async () => {
    prisma.store.findUnique.mockResolvedValue(null);

    await expect(service.list('user-1', { page: 1, pageSize: 20 })).resolves.toEqual({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
  });

  it('rejects a name that cannot become a slug', async () => {
    await expect(service.create('user-1', { name: '!!!' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps a duplicate slug to a conflict', async () => {
    prisma.collection.findMany.mockResolvedValue([]);
    prisma.collection.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(service.create('user-1', { name: 'Burgers' })).rejects.toBeInstanceOf(ConflictException);
  });

  it('does not update a collection from another store', async () => {
    prisma.collection.findFirst.mockResolvedValue(null);

    await expect(
      service.update('user-1', row.id, { name: 'Pizza' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.collection.update).not.toHaveBeenCalled();
  });

  it('rejects a parent cycle', async () => {
    prisma.collection.findFirst.mockResolvedValue(row);
    prisma.collection.findMany.mockResolvedValue([
      { id: row.id, parentId: null },
      { id: '22222222-2222-4222-8222-222222222222', parentId: row.id },
    ]);

    await expect(
      service.update('user-1', row.id, { parentId: '22222222-2222-4222-8222-222222222222' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects deleting a collection that has children', async () => {
    prisma.collection.findFirst.mockResolvedValue(row);
    prisma.collection.count.mockResolvedValue(1);

    await expect(service.remove('user-1', row.id)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.collection.delete).not.toHaveBeenCalled();
  });
});
