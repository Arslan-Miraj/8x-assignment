import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { SelectPlanInput } from './subscriptions.schemas.js';

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMine(userId: string) {
    const store = await this.prisma.store.findUnique({
      where: { userId },
      select: {
        subscription: {
          select: {
            status: true,
            plan: { select: { name: true, productLimit: true } },
          },
        },
      },
    });
    if (!store) throw new NotFoundException('Store not found');
    if (!store.subscription) throw new NotFoundException('Subscription not found');
    return {
      planName: store.subscription.plan.name,
      status: store.subscription.status,
      productLimit: store.subscription.plan.productLimit,
    };
  }

  async select(userId: string, input: SelectPlanInput) {
    const store = await this.prisma.store.findUnique({
      where: { userId },
      select: { id: true, subscription: { select: { id: true } } },
    });
    if (!store) throw new NotFoundException('Store not found');
    if (!store.subscription) throw new NotFoundException('Subscription not found');

    const plan = await this.prisma.plan.upsert({
      where: { name: input.planName },
      update: input.planName === 'Pro' ? { productLimit: null } : {},
      create: {
        name: input.planName,
        monthlyPrice: input.planName === 'Free' ? 0 : 3999,
        productLimit: input.planName === 'Free' ? 10 : null,
      },
    });
    const currentPeriodStart = new Date();
    const currentPeriodEnd = new Date(currentPeriodStart);
    currentPeriodEnd.setUTCMonth(currentPeriodEnd.getUTCMonth() + 1);
    await this.prisma.subscription.update({
      where: { storeId: store.id },
      data: {
        planId: plan.id,
        status: 'active',
        currentPeriodStart,
        currentPeriodEnd,
      },
    });
    return {
      planName: plan.name,
      status: 'active',
      productLimit: plan.productLimit,
    };
  }
}
