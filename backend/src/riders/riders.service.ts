import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateRiderInput, UpdateRiderInput } from './riders.schemas.js';

@Injectable()
export class RidersService {
  constructor(private readonly prisma: PrismaService) {}

  private async storeId(userId: string) {
    const store = await this.prisma.store.findUnique({
      where: { userId },
      select: {
        id: true,
        subscription: {
          select: { status: true, plan: { select: { name: true } } },
        },
      },
    });
    if (!store) throw new NotFoundException('Store not found');
    if (
      store.subscription?.status !== 'active' ||
      !['Pro', 'Enterprise'].includes(store.subscription.plan.name)
    ) {
      throw new ForbiddenException(
        'Rider management is included in Pro and Enterprise.',
      );
    }
    return store.id;
  }

  async list(userId: string) {
    const storeId = await this.storeId(userId);
    const items = await this.prisma.rider.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
    });
    return { items };
  }

  async create(userId: string, input: CreateRiderInput) {
    const storeId = await this.storeId(userId);
    try {
      return await this.prisma.rider.create({
        data: {
          ...input,
          storeId,
          profileImageUrl: input.profileImageUrl ?? null,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A rider with this phone number already exists.',
        );
      }
      throw error;
    }
  }

  async update(userId: string, riderId: string, input: UpdateRiderInput) {
    const storeId = await this.storeId(userId);
    const rider = await this.prisma.rider.findFirst({
      where: { id: riderId, storeId },
    });
    if (!rider) throw new NotFoundException('Rider not found');
    if (input.availability === 'available' && rider.availability !== 'available') {
      const assignments = await this.prisma.order.count({
        where: {
          riderId,
          storeId,
          deliveryStatus: { not: 'delivered' },
          status: { not: 'delivered' },
        },
      });
      if (assignments > 0) throw new ConflictException('This rider still has an active delivery.');
    }
    try {
      return await this.prisma.rider.update({
        where: { id: riderId },
        data: input,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A rider with this phone number already exists.',
        );
      }
      throw error;
    }
  }
}
