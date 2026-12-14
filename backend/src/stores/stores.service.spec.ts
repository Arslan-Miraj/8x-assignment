import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { StoresService } from './stores.service.js';

const input = {
  name: 'Urban Fashion',
  businessName: 'Urban Fashion Pvt',
  category: 'Restaurants',
  description: 'Clothes',
  slug: 'urban-fashion',
  primaryColor: '#0C0C10',
};

describe('StoresService', () => {
  const tx = {
    plan: { findUnique: vi.fn() },
    store: { create: vi.fn() },
    subscription: { create: vi.fn() },
  };
  const prisma = {
    store: { findUnique: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(async (run: (client: typeof tx) => Promise<unknown>) => run(tx)),
  };
  const service = new StoresService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.store.findUnique.mockResolvedValue(null);
    tx.plan.findUnique.mockResolvedValue({ id: 'plan-free', name: 'Free' });
    tx.store.create.mockResolvedValue({
      id: 'store-1',
      name: input.name,
      businessName: input.businessName,
      category: input.category,
      description: input.description,
      slug: input.slug,
      logoUrl: null,
      primaryColor: input.primaryColor,
      bannerUrl: null,
      isPublished: false,
      createdAt: new Date('2026-12-13T10:00:00.000Z'),
      updatedAt: new Date('2026-12-13T10:00:00.000Z'),
    });
    tx.subscription.create.mockResolvedValue({ id: 'sub-1' });
  });

  it('creates the store for the authenticated user and assigns Free', async () => {
    const store = await service.create('user-1', input);

    expect(store.slug).toBe('urban-fashion');
    expect(store.isPublished).toBe(false);
    expect(tx.store.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1', slug: 'urban-fashion', isPublished: false }),
      }),
    );
    const subscription = tx.subscription.create.mock.calls[0]?.[0].data;
    expect(subscription.storeId).toBe('store-1');
    expect(subscription.planId).toBe('plan-free');
    expect(subscription.status).toBe('active');
    expect(subscription.currentPeriodEnd.getUTCMonth()).toBe(
      (subscription.currentPeriodStart.getUTCMonth() + 1) % 12,
    );
  });

  it('rejects a second store for the same user', async () => {
    prisma.store.findUnique.mockResolvedValue({ id: 'store-1' });

    await expect(service.create('user-1', input)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('maps a taken slug to a conflict', async () => {
    prisma.$transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: ['slug'] },
      }),
    );

    await expect(service.create('user-1', input)).rejects.toThrow(
      'That store address is already taken.',
    );
  });

  it('updates only the authenticated seller store', async () => {
    const row = {
      id: 'store-1',
      ...input,
      logoUrl: null,
      faviconUrl: null,
      adminName: 'Cheesy',
      adminLogoUrl: null,
      bannerUrl: null,
      isPublished: false,
      subscription: { status: 'active', plan: { name: 'Pro' } },
      createdAt: new Date('2026-12-13T10:00:00.000Z'),
      updatedAt: new Date('2026-12-13T10:00:00.000Z'),
    };
    prisma.store.findUnique.mockResolvedValue(row);
    prisma.store.update.mockResolvedValue({ ...row, name: 'Renamed', slug: 'renamed', isPublished: true });

    const saved = await service.update('user-1', {
      ...input,
      name: 'Renamed',
      slug: 'renamed',
      description: 'Clothes',
      logoUrl: null,
      primaryColor: '#0C0C10',
      heroHeading: 'Cheesy Bites',
      heroSubtext: 'One stop.',
      brandStory: 'We started with one grill.',
      whatsappNumber: '+923001234567',
      address: '12 Mall Road',
      operatingHours: 'Mon–Sun, 11:00 AM – 11:00 PM',
      pickupAvailable: true,
      deliveryAvailable: false,
      instagramUrl: 'https://instagram.com/cheesy',
      facebookUrl: null,
      tiktokUrl: null,
      faviconUrl: null,
      adminName: 'Cheesy',
      adminLogoUrl: null,
      isOpen: false,
    });

    expect(saved.name).toBe('Renamed');
    expect(saved.isPublished).toBe(true);
    expect(prisma.store.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1' },
        data: expect.objectContaining({
          isPublished: true,
          heroHeading: 'Cheesy Bites',
          brandStory: 'We started with one grill.',
          whatsappNumber: '+923001234567',
          pickupAvailable: true,
          deliveryAvailable: false,
          instagramUrl: 'https://instagram.com/cheesy',
          faviconUrl: null,
          adminName: 'Cheesy',
          isOpen: false,
        }),
      }),
    );
  });

  it('rejects a branding change on the Free plan and still saves the rest of the store', async () => {
    const free = {
      id: 'store-1',
      ...input,
      logoUrl: null,
      faviconUrl: null,
      adminName: '',
      adminLogoUrl: null,
      bannerUrl: null,
      isPublished: true,
      subscription: { status: 'active', plan: { name: 'Free' } },
      createdAt: new Date('2026-12-13T10:00:00.000Z'),
      updatedAt: new Date('2026-12-13T10:00:00.000Z'),
    };
    prisma.store.findUnique.mockResolvedValue(free);

    await expect(
      service.update('user-1', {
        ...input,
        description: 'Clothes',
        logoUrl: null,
        primaryColor: '#0C0C10',
        heroHeading: '',
        heroSubtext: '',
        brandStory: '',
        whatsappNumber: '',
        address: '',
        operatingHours: '',
        pickupAvailable: false,
        deliveryAvailable: false,
        instagramUrl: null,
        facebookUrl: null,
        tiktokUrl: null,
        faviconUrl: 'https://cdn.example/icon.png',
        adminName: 'Logo',
        adminLogoUrl: null,
        isOpen: true,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.store.update).not.toHaveBeenCalled();

    prisma.store.update.mockResolvedValue({ ...free, name: 'Renamed', isPublished: true });
    await service.update('user-1', {
      ...input,
      name: 'Renamed',
      description: 'Clothes',
      logoUrl: null,
      primaryColor: '#0C0C10',
      heroHeading: '',
      heroSubtext: '',
      brandStory: '',
      whatsappNumber: '',
      address: '',
      operatingHours: '',
      pickupAvailable: false,
      deliveryAvailable: false,
      instagramUrl: null,
      facebookUrl: null,
      tiktokUrl: null,
      faviconUrl: null,
      adminName: '',
      adminLogoUrl: null,
      isOpen: true,
    });
    expect(prisma.store.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ name: 'Renamed', faviconUrl: null, adminName: '', adminLogoUrl: null }),
      }),
    );
  });

  it('does not update a store for a seller who has none', async () => {
    prisma.store.findUnique.mockResolvedValue(null);

    await expect(
      service.update('user-2', {
        ...input,
        description: '',
        logoUrl: null,
        primaryColor: null,
        heroHeading: '',
        heroSubtext: '',
        brandStory: '',
        whatsappNumber: '',
        address: '',
        operatingHours: '',
        pickupAvailable: false,
        deliveryAvailable: false,
        instagramUrl: null,
        facebookUrl: null,
        tiktokUrl: null,
        faviconUrl: null,
        adminName: '',
        adminLogoUrl: null,
        isOpen: true,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.store.update).not.toHaveBeenCalled();
  });

  it('treats the seller’s own link as available and another store’s link as taken', async () => {
    prisma.store.findUnique.mockImplementation(async (args: { where: { userId?: string; slug?: string } }) => {
      if (args.where.userId === 'user-1') return { slug: 'urban-fashion' };
      if (args.where.slug === 'taken-name') return { id: 'store-2' };
      return null;
    });

    await expect(service.slugAvailable('user-1', 'urban-fashion')).resolves.toEqual({ available: true });
    await expect(service.slugAvailable('user-1', 'taken-name')).resolves.toEqual({ available: false });
    await expect(service.slugAvailable('user-1', 'fresh-name')).resolves.toEqual({ available: true });
  });

  it('shows a published store and hides one that is not published', async () => {
    const published = {
      id: 'store-1',
      ...input,
      logoUrl: null,
      faviconUrl: null,
      bannerUrl: null,
      heroHeading: 'Hello',
      heroSubtext: 'Come in',
      brandStory: 'A family kitchen.',
      whatsappNumber: '+923001234567',
      address: '12 Mall Road',
      operatingHours: 'Mon–Sun, 11:00 AM – 11:00 PM',
      pickupAvailable: true,
      deliveryAvailable: false,
      instagramUrl: 'https://instagram.com/cheesy',
      facebookUrl: null,
      tiktokUrl: null,
      isOpen: true,
      isPublished: true,
      createdAt: new Date('2026-12-13T10:00:00.000Z'),
      updatedAt: new Date('2026-12-13T10:00:00.000Z'),
    };
    prisma.store.findUnique.mockResolvedValueOnce(published);
    await expect(service.getPublic('urban-fashion')).resolves.toEqual({
      name: 'Urban Fashion',
      slug: 'urban-fashion',
      description: 'Clothes',
      logoUrl: null,
      faviconUrl: null,
      primaryColor: '#0C0C10',
      heroHeading: 'Hello',
      heroSubtext: 'Come in',
      brandStory: 'A family kitchen.',
      whatsappNumber: '+923001234567',
      address: '12 Mall Road',
      operatingHours: 'Mon–Sun, 11:00 AM – 11:00 PM',
      pickupAvailable: true,
      deliveryAvailable: false,
      instagramUrl: 'https://instagram.com/cheesy',
      facebookUrl: null,
      tiktokUrl: null,
      isOpen: true,
    });

    prisma.store.findUnique.mockResolvedValueOnce({ ...published, isPublished: false });
    await expect(service.getPublic('urban-fashion')).rejects.toBeInstanceOf(NotFoundException);

    prisma.store.findUnique.mockResolvedValueOnce({
      ...published,
      faviconUrl: 'https://cdn.example/icon.png',
      subscription: { status: 'active', plan: { name: 'Free' } },
    });
    await expect(service.getPublic('urban-fashion')).resolves.toMatchObject({ faviconUrl: null });

    prisma.store.findUnique.mockResolvedValueOnce({
      ...published,
      faviconUrl: 'https://cdn.example/icon.png',
      subscription: { status: 'active', plan: { name: 'Pro' } },
    });
    await expect(service.getPublic('urban-fashion')).resolves.toMatchObject({
      faviconUrl: 'https://cdn.example/icon.png',
    });
  });

  it('reads only the store owned by the authenticated user', async () => {
    prisma.store.findUnique.mockResolvedValue(null);

    await expect(service.getMine('user-2')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.store.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-2' } }),
    );
  });
});
