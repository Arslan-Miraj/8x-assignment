import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { whatsappKey } from '../customers/whatsapp-key.js';
import type { PricedOrderItem } from './order-pricing.js';
import type {
  DeliveryStatus,
  ListOrdersQuery,
  OrderStatus,
  OrderType,
} from './orders.schemas.js';

const orderInclude = {
  store: { select: { name: true } },
  rider: {
    select: {
      id: true,
      name: true,
      phone: true,
      availability: true,
      accountStatus: true,
    },
  },
  items: { orderBy: { id: 'asc' as const } },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export type SellerOrder = {
  id: string;
  orderNumber: string;
  storeName: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  subtotal: string;
  total: string;
  paymentMethod: string;
  paymentStatus: string;
  orderType: OrderType;
  status: OrderStatus;
  riderId: string | null;
  deliveryStatus: DeliveryStatus;
  itemCount: number;
  rider: {
    id: string;
    name: string;
    phone: string;
    availability: string;
    accountStatus: string;
  } | null;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    productId: string;
    productName: string;
    variantDescription: string | null;
    unitPrice: string;
    quantity: number;
    subtotal: string;
  }>;
};

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findStoreId(userId: string): Promise<string | null> {
    return this.prisma.store
      .findUnique({ where: { userId }, select: { id: true } })
      .then((store) => store?.id ?? null);
  }

  findStoreAccess(userId: string) {
    return this.prisma.store.findUnique({
      where: { userId },
      select: {
        id: true,
        subscription: {
          select: { status: true, plan: { select: { name: true } } },
        },
      },
    });
  }

  listAvailableRiders(storeId: string) {
    return this.prisma.rider.findMany({
      where: { storeId, availability: { in: ['available', 'busy'] }, accountStatus: 'active' },
      select: { id: true, name: true, phone: true, availability: true },
      orderBy: { name: 'asc' },
    });
  }

  async list(storeId: string, query: ListOrdersQuery) {
    const where = {
      storeId,
      ...(query.status ? { status: query.status } : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        include: orderInclude,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);

    return {
      items: rows.map((row) => this.serialize(row, false)),
      page: query.page,
      pageSize: query.pageSize,
      total,
    };
  }

  async findForStore(
    storeId: string,
    orderId: string,
  ): Promise<SellerOrder | null> {
    const row = await this.prisma.order.findFirst({
      where: { id: orderId, storeId },
      include: orderInclude,
    });
    return row ? this.serialize(row, true) : null;
  }

  findPublishedStore(slug: string) {
    return this.prisma.store.findFirst({
      where: { slug, isPublished: true },
      select: { id: true, isOpen: true },
    });
  }

  findOrderProducts(storeId: string, productIds: string[]) {
    return this.prisma.product.findMany({
      where: { storeId, id: { in: productIds }, isPublished: true },
      select: {
        id: true,
        name: true,
        price: true,
        isAvailable: true,
        variants: {
          select: { id: true, name: true, price: true, isAvailable: true },
        },
        groups: {
          where: { isActive: true },
          select: {
            name: true,
            selectionType: true,
            isRequired: true,
            minSelections: true,
            maxSelections: true,
            choices: {
              select: {
                id: true,
                name: true,
                priceAdjustment: true,
                isAvailable: true,
              },
            },
          },
        },
      },
    });
  }

  async createGuestOrder(input: {
    storeId: string;
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    customerAddress?: string;
    paymentMethod: string;
    paymentStatus: string;
    orderType: OrderType;
    subtotal: string;
    total: string;
    items: PricedOrderItem[];
  }): Promise<SellerOrder> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const row = await this.prisma.$transaction(async (tx) => {
          const phoneKey = whatsappKey(input.customerPhone);
          const savedAddress = input.deliveryAddress || input.customerAddress || '';
          if (phoneKey) {
            await tx.customer.upsert({
              where: { storeId_phoneKey: { storeId: input.storeId, phoneKey } },
              create: {
                storeId: input.storeId,
                name: input.customerName,
                whatsappNumber: input.customerPhone,
                phoneKey,
                address: savedAddress,
              },
              update: {
                name: input.customerName,
                whatsappNumber: input.customerPhone,
                ...(savedAddress ? { address: savedAddress } : {}),
              },
            });
          }
          const count = await tx.order.count({
            where: { storeId: input.storeId },
          });
          return tx.order.create({
            data: {
              storeId: input.storeId,
              orderNumber: String(count + 1),
              customerName: input.customerName,
              customerPhone: input.customerPhone,
              deliveryAddress: input.deliveryAddress,
              subtotal: input.subtotal,
              total: input.total,
              paymentMethod: input.paymentMethod,
              paymentStatus: input.paymentStatus,
              orderType: input.orderType,
              status: 'new',
              items: { create: input.items },
            },
            include: orderInclude,
          });
        });
        return this.serialize(row, true);
      } catch (error) {
        const retry =
          attempt < 2 &&
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002';
        if (!retry) throw error;
      }
    }
    throw new Error('The order could not be saved.');
  }

  async updateStatus(
    storeId: string,
    orderId: string,
    status: OrderStatus,
  ): Promise<SellerOrder | null> {
    const existing = await this.prisma.order.findFirst({
      where: { id: orderId, storeId },
      select: { id: true },
    });
    if (!existing) return null;

    const row = await this.prisma.order.update({
      where: { id: orderId },
      data: { status },
      include: orderInclude,
    });
    return this.serialize(row, true);
  }

  async assignRider(
    storeId: string,
    orderId: string,
    riderId: string | null,
  ): Promise<SellerOrder | null> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, storeId },
        select: { riderId: true, status: true, deliveryStatus: true, orderType: true },
      });
      if (!order) return null;
      if (riderId && order.orderType === 'pickup') throw new Error('PICKUP_ORDER');
      if (order.deliveryStatus === 'delivered' || order.status === 'delivered') {
        throw new Error('ORDER_NOT_ASSIGNABLE');
      }
      if (riderId) {
        const rider = await tx.rider.findFirst({
          where: { id: riderId, storeId },
        });
        if (!rider) return null;
        if (rider.accountStatus !== 'active' || rider.availability === 'inactive') {
          throw new Error('RIDER_UNAVAILABLE');
        }
      }
      const updated = await tx.order.update({
        where: { id: orderId },
        data: { riderId },
        include: orderInclude,
      });
      if (order.riderId && order.riderId !== riderId) {
        const active = await tx.order.count({
          where: {
            riderId: order.riderId,
            storeId,
            deliveryStatus: { not: 'delivered' },
            status: { not: 'delivered' },
          },
        });
        if (active === 0)
          await tx.rider.updateMany({
            where: { id: order.riderId, storeId, availability: 'busy' },
            data: { availability: 'available' },
          });
      }
      if (riderId)
        await tx.rider.update({
          where: { id: riderId },
          data: { availability: 'busy' },
        });
      return this.serialize(updated, true);
    });
  }

  async updateDeliveryStatus(
    storeId: string,
    orderId: string,
    status: DeliveryStatus,
  ): Promise<SellerOrder | null> {
    const existing = await this.prisma.order.findFirst({
      where: { id: orderId, storeId },
      select: { id: true, riderId: true },
    });
    if (!existing) return null;
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        deliveryStatus: status,
        ...(status === 'preparing'
          ? { status: 'preparing' as const }
          : status === 'ready_for_pickup'
            ? { status: 'ready_to_pick' as const }
            : status === 'picked_up_by_rider' || status === 'out_for_delivery'
              ? { status: 'ready_to_deliver' as const }
              : status === 'delivered'
                ? { status: 'delivered' as const }
                : {}),
      },
      include: orderInclude,
    });
    if (status === 'delivered' && existing.riderId) {
      const active = await this.prisma.order.count({
        where: {
          riderId: existing.riderId,
          storeId,
          deliveryStatus: { not: 'delivered' },
          status: { not: 'delivered' },
        },
      });
      if (active === 0)
        await this.prisma.rider.updateMany({
          where: { id: existing.riderId, storeId, availability: 'busy' },
          data: { availability: 'available' },
        });
    }
    return this.serialize(updated, true);
  }

  private serialize(row: OrderRow, includeItems: boolean): SellerOrder {
    return {
      id: row.id,
      orderNumber: row.orderNumber,
      storeName: row.store.name,
      customerName: row.customerName,
      customerPhone: row.customerPhone,
      deliveryAddress: row.deliveryAddress,
      subtotal: row.subtotal.toFixed(2),
      total: row.total.toFixed(2),
      paymentMethod: row.paymentMethod,
      paymentStatus: row.paymentStatus,
      orderType: row.orderType,
      status: row.status,
      riderId: row.riderId,
      deliveryStatus: row.deliveryStatus,
      itemCount: row.items.reduce((count, item) => count + item.quantity, 0),
      rider: row.rider,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      items: includeItems
        ? row.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            productName: item.productName,
            variantDescription: item.variantDescription,
            unitPrice: item.unitPrice.toFixed(2),
            quantity: item.quantity,
            subtotal: item.subtotal.toFixed(2),
          }))
        : [],
    };
  }
}
