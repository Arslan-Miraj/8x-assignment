import {
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateStoreInput, UpdateStoreInput } from './stores.schemas.js';

const storeSelect = {
  id: true,
  name: true,
  businessName: true,
  category: true,
  description: true,
  slug: true,
  logoUrl: true,
  faviconUrl: true,
  adminName: true,
  adminLogoUrl: true,
  primaryColor: true,
  bannerUrl: true,
  heroHeading: true,
  heroSubtext: true,
  brandStory: true,
  whatsappNumber: true,
  address: true,
  operatingHours: true,
  pickupAvailable: true,
  deliveryAvailable: true,
  instagramUrl: true,
  facebookUrl: true,
  tiktokUrl: true,
  isOpen: true,
  isPublished: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.StoreSelect;

type StoreRow = Prisma.StoreGetPayload<{ select: typeof storeSelect }>;

@Injectable()
export class StoresService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, input: CreateStoreInput) {
    const existing = await this.prisma.store.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('You already have a store.');
    }

    try {
      const store = await this.prisma.$transaction(async (tx) => {
        const plan = await tx.plan.findUnique({ where: { name: 'Free' } });
        if (!plan) {
          throw new InternalServerErrorException('The Free plan is not available.');
        }
        const created = await tx.store.create({
          data: {
            userId,
            name: input.name,
            businessName: input.businessName,
            category: input.category,
            description: input.description ?? '',
            slug: input.slug,
            logoUrl: input.logoUrl ?? null,
            primaryColor: input.primaryColor ?? null,
            isPublished: false,
          },
          select: storeSelect,
        });
        const currentPeriodStart = new Date();
        const currentPeriodEnd = new Date(currentPeriodStart);
        currentPeriodEnd.setUTCMonth(currentPeriodEnd.getUTCMonth() + 1);
        await tx.subscription.create({
          data: {
            storeId: created.id,
            planId: plan.id,
            status: 'active',
            currentPeriodStart,
            currentPeriodEnd,
          },
        });
        return created;
      });
      return present(store);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = String(error.meta?.target ?? '');
        if (target.includes('slug')) {
          throw new ConflictException('That store address is already taken.');
        }
        throw new ConflictException('You already have a store.');
      }
      throw error;
    }
  }

  async getMine(userId: string) {
    const store = await this.findMine(userId);
    return present(store);
  }

  async update(userId: string, input: UpdateStoreInput) {
    const current = await this.prisma.store.findUnique({
      where: { userId },
      select: {
        ...storeSelect,
        subscription: { select: { status: true, plan: { select: { name: true } } } },
      },
    });
    if (!current) throw new NotFoundException('Store not found');
    const paid = hasPaidPlan(current.subscription);
    const brandingChanged =
      input.faviconUrl !== current.faviconUrl ||
      input.adminName !== current.adminName ||
      input.adminLogoUrl !== current.adminLogoUrl;
    if (!paid && brandingChanged) {
      throw new ForbiddenException('Custom branding is included in Pro.');
    }
    try {
      const store = await this.prisma.store.update({
        where: { userId },
        data: {
          name: input.name,
          businessName: input.businessName,
          category: input.category,
          description: input.description,
          slug: input.slug,
          logoUrl: input.logoUrl,
          faviconUrl: paid ? input.faviconUrl : current.faviconUrl,
          adminName: paid ? input.adminName : current.adminName,
          adminLogoUrl: paid ? input.adminLogoUrl : current.adminLogoUrl,
          primaryColor: input.primaryColor,
          heroHeading: input.heroHeading,
          heroSubtext: input.heroSubtext,
          brandStory: input.brandStory,
          whatsappNumber: input.whatsappNumber,
          address: input.address,
          operatingHours: input.operatingHours,
          pickupAvailable: input.pickupAvailable,
          deliveryAvailable: input.deliveryAvailable,
          instagramUrl: input.instagramUrl,
          facebookUrl: input.facebookUrl,
          tiktokUrl: input.tiktokUrl,
          isOpen: input.isOpen,
          isPublished: true,
        },
        select: storeSelect,
      });
      return present(store);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('That store address is already taken.');
      }
      throw error;
    }
  }

  async slugAvailable(userId: string, slug: string) {
    const mine = await this.prisma.store.findUnique({
      where: { userId },
      select: { slug: true },
    });
    if (!mine) throw new NotFoundException('Store not found');
    if (mine.slug === slug) return { available: true };
    const taken = await this.prisma.store.findUnique({
      where: { slug },
      select: { id: true },
    });
    return { available: taken === null };
  }

  async getPublic(slug: string) {
    const store = await this.prisma.store.findUnique({
      where: { slug },
      select: {
        ...storeSelect,
        subscription: { select: { status: true, plan: { select: { name: true } } } },
      },
    });
    if (!store?.isPublished) throw new NotFoundException('Store not found');
    return {
      name: store.name,
      slug: store.slug,
      description: store.description,
      logoUrl: store.logoUrl,
      faviconUrl: hasPaidPlan(store.subscription) ? store.faviconUrl : null,
      primaryColor: store.primaryColor,
      heroHeading: store.heroHeading,
      heroSubtext: store.heroSubtext,
      brandStory: store.brandStory,
      whatsappNumber: store.whatsappNumber,
      address: store.address,
      operatingHours: store.operatingHours,
      pickupAvailable: store.pickupAvailable,
      deliveryAvailable: store.deliveryAvailable,
      instagramUrl: store.instagramUrl,
      facebookUrl: store.facebookUrl,
      tiktokUrl: store.tiktokUrl,
      isOpen: store.isOpen,
    };
  }

  private async findMine(userId: string) {
    const store = await this.prisma.store.findUnique({
      where: { userId },
      select: storeSelect,
    });
    if (!store) throw new NotFoundException('Store not found');
    return store;
  }
}

function hasPaidPlan(subscription: { status: string; plan: { name: string } } | null) {
  if (!subscription || subscription.status !== 'active') return false;
  return subscription.plan.name === 'Pro' || subscription.plan.name === 'Enterprise';
}

function present(store: StoreRow) {
  return {
    ...store,
    createdAt: store.createdAt.toISOString(),
    updatedAt: store.updatedAt.toISOString(),
  };
}
