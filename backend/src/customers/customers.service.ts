import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCustomerInput, UpdateCustomerInput } from './customers.schemas.js';
import { whatsappKey } from './whatsapp-key.js';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string) {
    const store = await this.paidStore(userId);

    const [customers, orders] = await Promise.all([
      this.prisma.customer.findMany({
        where: { storeId: store.id },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.order.findMany({
        where: { storeId: store.id },
        select: { customerPhone: true },
      }),
    ]);
    const orderCount = new Map<string, number>();
    for (const order of orders) {
      const key = whatsappKey(order.customerPhone);
      orderCount.set(key, (orderCount.get(key) ?? 0) + 1);
    }

    return {
      items: customers.map((customer) => ({
        id: customer.id,
        name: customer.name,
        whatsappNumber: customer.whatsappNumber,
        address: customer.address,
        orderCount: orderCount.get(customer.phoneKey) ?? 0,
        createdAt: customer.createdAt.toISOString(),
      })),
    };
  }

  async findByPhone(userId: string, phone: string) {
    const store = await this.prisma.store.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!store) throw new NotFoundException('Store not found');
    const phoneKey = whatsappKey(phone);
    if (!phoneKey) throw new BadRequestException('Enter a valid phone number.');
    const customer = await this.prisma.customer.findUnique({
      where: { storeId_phoneKey: { storeId: store.id, phoneKey } },
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return {
      id: customer.id,
      name: customer.name,
      whatsappNumber: customer.whatsappNumber,
      address: customer.address,
    };
  }

  async update(userId: string, customerId: string, input: UpdateCustomerInput) {
    const store = await this.paidStore(userId);
    const existing = await this.prisma.customer.findFirst({
      where: { id: customerId, storeId: store.id },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Customer not found');
    const phoneKey = whatsappKey(input.whatsappNumber);
    if (!phoneKey) throw new BadRequestException('Enter a valid phone number.');
    try {
      const customer = await this.prisma.customer.update({
        where: { id: customerId },
        data: {
          name: input.name,
          whatsappNumber: input.whatsappNumber,
          phoneKey,
          address: input.address,
        },
      });
      return {
        id: customer.id,
        name: customer.name,
        whatsappNumber: customer.whatsappNumber,
        address: customer.address,
        orderCount: await this.orderCount(store.id, customer.phoneKey),
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A customer with this WhatsApp number already exists.');
      }
      throw error;
    }
  }

  async create(userId: string, input: CreateCustomerInput) {
    const store = await this.paidStore(userId);
    const phoneKey = whatsappKey(input.whatsappNumber);
    if (!phoneKey) throw new BadRequestException('Enter a valid phone number.');
    try {
      const customer = await this.prisma.customer.create({
        data: {
          storeId: store.id,
          name: input.name,
          whatsappNumber: input.whatsappNumber,
          phoneKey,
          address: input.address,
        },
      });
      return {
        id: customer.id,
        name: customer.name,
        whatsappNumber: customer.whatsappNumber,
        address: customer.address,
        orderCount: 0,
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A customer with this WhatsApp number already exists.');
      }
      throw error;
    }
  }

  private async orderCount(storeId: string, phoneKey: string) {
    const orders = await this.prisma.order.findMany({
      where: { storeId },
      select: { customerPhone: true },
    });
    return orders.filter((order) => whatsappKey(order.customerPhone) === phoneKey).length;
  }

  private async paidStore(userId: string) {
    const store = await this.prisma.store.findUnique({
      where: { userId },
      select: {
        id: true,
        subscription: { select: { status: true, plan: { select: { name: true } } } },
      },
    });
    if (!store) throw new NotFoundException('Store not found');
    const planName = store.subscription?.plan.name;
    const paid =
      store.subscription?.status === 'active' && (planName === 'Pro' || planName === 'Enterprise');
    if (!paid) throw new ForbiddenException('Customer management is included in Pro.');
    return store;
  }
}
