import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { buildAnalytics, type AnalyticsOrder } from './analytics.compute.js';
import { resolveWindow } from './analytics.range.js';
import type { AnalyticsQuery } from './analytics.schemas.js';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string, query: AnalyticsQuery, now = new Date()) {
    const store = await this.prisma.store.findUnique({
      where: { userId },
      select: {
        id: true,
        subscription: { select: { status: true, plan: { select: { name: true } } } },
      },
    });
    if (!store) throw new NotFoundException('Store not found');
    const planName = store.subscription?.plan.name;
    const paid = store.subscription?.status === 'active' && (planName === 'Pro' || planName === 'Enterprise');
    if (!paid) throw new ForbiddenException('Sales analytics is included in Pro.');

    const window = resolveWindow(query.preset, query.from, query.to, now);
    const rows = await this.prisma.order.findMany({
      where: {
        storeId: store.id,
        createdAt: { gte: window.previousFrom, lt: window.to },
      },
      select: {
        customerPhone: true,
        status: true,
        total: true,
        createdAt: true,
        items: {
          select: {
            productId: true,
            productName: true,
            quantity: true,
            subtotal: true,
          },
        },
      },
    });

    const orders: AnalyticsOrder[] = rows.map((row) => ({
      customerPhone: row.customerPhone,
      status: row.status,
      total: row.total.toFixed(2),
      createdAt: row.createdAt,
      items: row.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        subtotal: item.subtotal.toFixed(2),
      })),
    }));

    const currentPhones = [
      ...new Set(
        orders
          .filter((order) => order.createdAt >= window.from && order.createdAt < window.to)
          .map((order) => order.customerPhone),
      ),
    ];
    const earlierRows =
      currentPhones.length === 0
        ? []
        : await this.prisma.order.findMany({
            where: {
              storeId: store.id,
              createdAt: { lt: window.from },
            },
            select: { customerPhone: true },
          });

    const productIds = [
      ...new Set(orders.flatMap((order) => order.items.map((item) => item.productId))),
    ];
    const products =
      productIds.length === 0
        ? []
        : await this.prisma.product.findMany({
            where: { storeId: store.id, id: { in: productIds } },
            select: {
              id: true,
              collectionId: true,
              collection: { select: { name: true } },
              images: { orderBy: { position: 'asc' }, take: 1, select: { imageUrl: true } },
            },
          });

    return buildAnalytics({
      window,
      bucket: query.bucket,
      orders,
      earlierPhones: earlierRows.map((row) => row.customerPhone),
      catalog: products.map((product) => ({
        id: product.id,
        imageUrl: product.images[0]?.imageUrl ?? null,
        collectionId: product.collectionId,
        collectionName: product.collection?.name ?? null,
      })),
    });
  }
}
