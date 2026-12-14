import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { productSlug, type ListProductsQuery, type ProductBody } from './products.schemas.js';

const productSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  collectionId: true,
  price: true,
  isPublished: true,
  isAvailable: true,
  featured: true,
  sortOrder: true,
  createdAt: true,
  updatedAt: true,
  images: {
    select: { imageUrl: true, position: true },
    orderBy: { position: 'asc' },
  },
  variants: {
    select: { id: true, name: true, price: true, isAvailable: true, sortOrder: true },
    orderBy: { sortOrder: 'asc' },
  },
  groups: {
    select: {
      id: true,
      name: true,
      selectionType: true,
      isRequired: true,
      minSelections: true,
      maxSelections: true,
      sortOrder: true,
      isActive: true,
      choices: {
        select: { id: true, name: true, priceAdjustment: true, isAvailable: true, sortOrder: true },
        orderBy: { sortOrder: 'asc' },
      },
    },
    orderBy: { sortOrder: 'asc' },
  },
} satisfies Prisma.ProductSelect;

type ProductRow = Prisma.ProductGetPayload<{ select: typeof productSelect }>;

const publicSelect = {
  id: true,
  name: true,
  description: true,
  collectionId: true,
  price: true,
  isAvailable: true,
  featured: true,
  images: {
    select: { imageUrl: true, position: true },
    orderBy: { position: 'asc' },
  },
  variants: {
    select: { id: true, name: true, price: true, isAvailable: true, sortOrder: true },
    orderBy: { sortOrder: 'asc' },
  },
  groups: {
    select: {
      id: true,
      name: true,
      selectionType: true,
      isRequired: true,
      minSelections: true,
      maxSelections: true,
      isActive: true,
      choices: {
        select: { id: true, name: true, priceAdjustment: true, isAvailable: true, sortOrder: true },
        orderBy: { sortOrder: 'asc' },
      },
    },
    orderBy: { sortOrder: 'asc' },
  },
  store: { select: { slug: true } },
} satisfies Prisma.ProductSelect;

type PublicRow = Prisma.ProductGetPayload<{ select: typeof publicSelect }>;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: ListProductsQuery) {
    const storeId = await this.findStoreId(userId);
    if (!storeId) {
      return { items: [], page: query.page, pageSize: query.pageSize, total: 0 };
    }

    const where = { storeId };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        select: productSelect,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      items: rows.map(presentProduct),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async get(userId: string, productId: string) {
    const storeId = await this.findStoreId(userId);
    const row = storeId
      ? await this.prisma.product.findFirst({ where: { id: productId, storeId }, select: productSelect })
      : null;
    if (!row) throw new NotFoundException('Product not found');
    return presentProduct(row);
  }

  async create(userId: string, input: ProductBody) {
    const storeId = await this.requireStoreId(userId);
    await this.assertCollection(storeId, input.collectionId);
    await this.assertWithinLimit(storeId);
    const slug = this.slugFromName(input.name);

    try {
      const created = await this.prisma.product.create({
        data: this.writeData(storeId, slug, input),
        select: productSelect,
      });
      return presentProduct(created);
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  async update(userId: string, productId: string, input: ProductBody) {
    const storeId = await this.requireStoreId(userId);
    const existing = await this.prisma.product.findFirst({
      where: { id: productId, storeId },
      select: { id: true, isPublished: true },
    });
    if (!existing) throw new NotFoundException('Product not found');
    await this.assertCollection(storeId, input.collectionId);
    if (!existing.isPublished) await this.assertWithinLimit(storeId);
    const slug = this.slugFromName(input.name);

    try {
      const saved = await this.prisma.$transaction(async (tx) => {
        await tx.productImage.deleteMany({ where: { productId } });
        await tx.productVariant.deleteMany({ where: { productId } });
        await tx.customizationGroup.deleteMany({ where: { productId } });
        return tx.product.update({
          where: { id: productId },
          data: this.writeData(storeId, slug, input) as Prisma.ProductUpdateInput,
          select: productSelect,
        });
      });
      return presentProduct(saved);
    } catch (error) {
      this.rethrowConstraint(error);
    }
  }

  async remove(userId: string, productId: string) {
    const storeId = await this.requireStoreId(userId);
    const existing = await this.prisma.product.findFirst({
      where: { id: productId, storeId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Product not found');
    await this.prisma.product.delete({ where: { id: productId } });
  }

  async listPublic(slug: string) {
    const store = await this.publishedStore(slug);
    const rows = await this.prisma.product.findMany({
      where: { storeId: store.id, isPublished: true },
      select: publicSelect,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      take: 100,
    });
    return { items: rows.map(presentPublic) };
  }

  async getPublic(productId: string) {
    const row = await this.prisma.product.findFirst({
      where: { id: productId, isPublished: true, store: { isPublished: true } },
      select: publicSelect,
    });
    if (!row) throw new NotFoundException('Product not found');
    return presentPublic(row);
  }

  private writeData(storeId: string, slug: string, input: ProductBody): Prisma.ProductCreateInput {
    return {
      store: { connect: { id: storeId } },
      collection: { connect: { id: input.collectionId } },
      name: input.name.trim(),
      slug,
      description: input.description.trim() || null,
      price: input.price,
      isPublished: true,
      isAvailable: input.isAvailable,
      featured: input.featured,
      images: {
        create: input.imageUrls.map((imageUrl, position) => ({ imageUrl, position })),
      },
      variants: {
        create: input.variants.map((variant) => ({
          name: variant.name.trim(),
          price: variant.price,
          isAvailable: variant.isAvailable,
          sortOrder: variant.sortOrder,
        })),
      },
      groups: {
        create: input.groups.map((group) => ({
          name: group.name.trim(),
          selectionType: group.selectionType,
          isRequired: group.isRequired,
          minSelections: group.minSelections,
          maxSelections: group.maxSelections,
          sortOrder: group.sortOrder,
          isActive: group.isActive,
          choices: {
            create: group.choices.map((choice) => ({
              name: choice.name.trim(),
              priceAdjustment: choice.priceAdjustment,
              isAvailable: choice.isAvailable,
              sortOrder: choice.sortOrder,
            })),
          },
        })),
      },
    };
  }

  private async assertCollection(storeId: string, collectionId: string) {
    const collection = await this.prisma.collection.findFirst({
      where: { id: collectionId, storeId },
      select: { id: true },
    });
    if (!collection) throw new BadRequestException('Choose a collection in this store.');
  }

  private async assertWithinLimit(storeId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { storeId },
      select: { plan: { select: { productLimit: true } } },
    });
    const limit = subscription?.plan.productLimit;
    if (limit == null) return;
    const published = await this.prisma.product.count({
      where: { storeId, isPublished: true },
    });
    if (published >= limit) {
      throw new ConflictException(`This plan allows ${limit} published products.`);
    }
  }

  private slugFromName(name: string) {
    const slug = productSlug(name);
    if (!slug) throw new BadRequestException('Use a product name with letters or numbers.');
    return slug;
  }

  private async publishedStore(slug: string) {
    const store = await this.prisma.store.findUnique({
      where: { slug },
      select: { id: true, isPublished: true },
    });
    if (!store?.isPublished) throw new NotFoundException('Store not found');
    return store;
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
      throw new ConflictException('That product name is already used.');
    }
    throw error;
  }
}

function presentProduct(row: ProductRow) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? '',
    collectionId: row.collectionId,
    price: row.price.toFixed(2),
    isPublished: row.isPublished,
    isAvailable: row.isAvailable,
    featured: row.featured,
    sortOrder: row.sortOrder,
    imageUrls: row.images.map((image) => image.imageUrl),
    variants: row.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      price: variant.price.toFixed(2),
      isAvailable: variant.isAvailable,
      sortOrder: variant.sortOrder,
    })),
    groups: row.groups.map((group) => ({
      id: group.id,
      name: group.name,
      selectionType: group.selectionType,
      isRequired: group.isRequired,
      minSelections: group.minSelections,
      maxSelections: group.maxSelections,
      sortOrder: group.sortOrder,
      isActive: group.isActive,
      choices: group.choices.map((choice) => ({
        id: choice.id,
        name: choice.name,
        priceAdjustment: choice.priceAdjustment.toFixed(2),
        isAvailable: choice.isAvailable,
        sortOrder: choice.sortOrder,
      })),
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function presentPublic(row: PublicRow) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    collectionId: row.collectionId,
    imageUrl: row.images[0]?.imageUrl ?? null,
    price: row.price.toFixed(2),
    isAvailable: row.isAvailable,
    featured: row.featured,
    storeSlug: row.store.slug,
    variants: row.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      price: variant.price.toFixed(2),
      isAvailable: variant.isAvailable,
    })),
    groups: row.groups
      .filter((group) => group.isActive)
      .map((group) => ({
        id: group.id,
        name: group.name,
        selectionType: group.selectionType,
        isRequired: group.isRequired,
        minSelections: group.minSelections,
        maxSelections: group.maxSelections,
        choices: group.choices
          .filter((choice) => choice.isAvailable)
          .map((choice) => ({
            id: choice.id,
            name: choice.name,
            priceAdjustment: choice.priceAdjustment.toFixed(2),
          })),
      })),
  };
}
