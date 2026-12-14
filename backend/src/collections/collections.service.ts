import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  collectionSlug,
  type CreateCollectionInput,
  type ListCollectionsQuery,
  type UpdateCollectionInput,
} from './collections.schemas.js';

const collectionSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  imageUrl: true,
  parentId: true,
  sortOrder: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CollectionSelect;

type CollectionRow = Prisma.CollectionGetPayload<{ select: typeof collectionSelect }>;

@Injectable()
export class CollectionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: ListCollectionsQuery) {
    const storeId = await this.findStoreId(userId);
    if (!storeId) {
      return { items: [], page: query.page, pageSize: query.pageSize, total: 0 };
    }

    const where = { storeId };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.collection.count({ where }),
      this.prisma.collection.findMany({
        where,
        select: collectionSelect,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      items: rows.map(toCollection),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async listPublic(slug: string) {
    const store = await this.prisma.store.findUnique({
      where: { slug },
      select: { id: true, isPublished: true },
    });
    if (!store?.isPublished) throw new NotFoundException('Store not found');

    const rows = await this.prisma.collection.findMany({
      where: { storeId: store.id, isActive: true },
      select: collectionSelect,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return { items: rows.map(toCollection) };
  }

  async create(userId: string, input: CreateCollectionInput) {
    const storeId = await this.requireStoreId(userId);
    const slug = this.slugFromName(input.name);
    await this.assertParent(storeId, null, input.parentId ?? null);

    try {
      const created = await this.prisma.collection.create({
        data: {
          storeId,
          name: input.name.trim(),
          slug,
          parentId: input.parentId ?? null,
          imageUrl: input.imageUrl ?? null,
        },
        select: collectionSelect,
      });
      return toCollection(created);
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  async update(userId: string, collectionId: string, input: UpdateCollectionInput) {
    const storeId = await this.requireStoreId(userId);
    const current = await this.findOwned(storeId, collectionId);
    const parentId = input.parentId === undefined ? current.parentId : input.parentId;
    await this.assertParent(storeId, collectionId, parentId);

    try {
      const updated = await this.prisma.collection.update({
        where: { id: collectionId },
        data: {
          ...(input.name === undefined
            ? {}
            : { name: input.name.trim(), slug: this.slugFromName(input.name) }),
          ...(input.parentId === undefined ? {} : { parentId: input.parentId }),
          ...(input.imageUrl === undefined ? {} : { imageUrl: input.imageUrl }),
        },
        select: collectionSelect,
      });
      return toCollection(updated);
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  async remove(userId: string, collectionId: string) {
    const storeId = await this.requireStoreId(userId);
    await this.findOwned(storeId, collectionId);
    const children = await this.prisma.collection.count({
      where: { storeId, parentId: collectionId },
    });
    if (children > 0) {
      throw new ConflictException('Delete its child collections first.');
    }
    await this.prisma.collection.delete({ where: { id: collectionId } });
  }

  private slugFromName(name: string) {
    const slug = collectionSlug(name);
    if (!slug) {
      throw new BadRequestException('Use letters or numbers in the collection name.');
    }
    return slug;
  }

  private async assertParent(storeId: string, collectionId: string | null, parentId: string | null) {
    if (!parentId) return;
    if (collectionId && parentId === collectionId) {
      throw new ConflictException('A collection cannot be its own parent or create a circular hierarchy.');
    }

    const rows = await this.prisma.collection.findMany({
      where: { storeId },
      select: { id: true, parentId: true },
    });
    const parents = new Map(rows.map((row) => [row.id, row.parentId]));
    if (!parents.has(parentId)) throw new NotFoundException('Collection not found');

    let current: string | null = parentId;
    const seen = new Set<string>();
    while (current) {
      if (collectionId && current === collectionId) {
        throw new ConflictException(
          'A collection cannot be its own parent or create a circular hierarchy.',
        );
      }
      if (seen.has(current)) return;
      seen.add(current);
      current = parents.get(current) ?? null;
    }
  }

  private async findOwned(storeId: string, collectionId: string) {
    const collection = await this.prisma.collection.findFirst({
      where: { id: collectionId, storeId },
      select: collectionSelect,
    });
    if (!collection) throw new NotFoundException('Collection not found');
    return collection;
  }

  private async requireStoreId(userId: string) {
    const storeId = await this.findStoreId(userId);
    if (!storeId) throw new NotFoundException('Store not found');
    return storeId;
  }

  private findStoreId(userId: string) {
    return this.prisma.store
      .findUnique({ where: { userId }, select: { id: true } })
      .then((store) => store?.id ?? null);
  }

  private rethrowConstraint(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('That collection already exists.');
    }
    if (error instanceof Error && /circular hierarchy|own parent/i.test(error.message)) {
      throw new ConflictException('A collection cannot be its own parent or create a circular hierarchy.');
    }
    throw error;
  }
}

function toCollection(row: CollectionRow) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.imageUrl,
    parentId: row.parentId,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
