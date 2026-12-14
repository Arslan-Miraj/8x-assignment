import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { priceOrderItems } from './order-pricing.js';
import { OrdersRepository } from './orders.repository.js';
import {
  allowedTransitions,
  allowedDeliveryTransitions,
  type DeliveryStatus,
  type ListOrdersQuery,
  type OrderStatus,
  type CreateSellerOrderInput,
  type PlaceOrderInput,
} from './orders.schemas.js';

@Injectable()
export class OrdersService {
  constructor(private readonly orders: OrdersRepository) {}

  async list(userId: string, query: ListOrdersQuery) {
    const storeId = await this.orders.findStoreId(userId);
    if (!storeId) {
      return {
        items: [],
        page: query.page,
        pageSize: query.pageSize,
        total: 0,
      };
    }
    const page = await this.orders.list(storeId, query);
    return {
      ...page,
      items: page.items.map(({ items: _items, ...order }) => order),
    };
  }

  async get(userId: string, orderId: string) {
    const order = await this.findOwned(userId, orderId);
    return order;
  }

  async place(input: PlaceOrderInput) {
    const store = await this.orders.findPublishedStore(input.slug);
    if (!store) throw new NotFoundException('Store not found');
    if (!store.isOpen) throw new ConflictException('This store is closed.');
    const products = await this.orders.findOrderProducts(
      store.id,
      input.items.map((item) => item.productId),
    );
    const priced = priceOrderItems(input.items, products);
    return this.orders.createGuestOrder({
      storeId: store.id,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      deliveryAddress: input.deliveryAddress,
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'unpaid',
      orderType: 'delivery',
      subtotal: priced.subtotal,
      total: priced.subtotal,
      items: priced.items,
    });
  }

  async createForSeller(userId: string, input: CreateSellerOrderInput) {
    const storeId = await this.orders.findStoreId(userId);
    if (!storeId) throw new NotFoundException('Store not found');
    const products = await this.orders.findOrderProducts(
      storeId,
      input.items.map((item) => item.productId),
    );
    const priced = priceOrderItems(input.items, products);
    return this.orders.createGuestOrder({
      storeId,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      deliveryAddress: input.deliveryAddress,
      customerAddress: input.customerAddress ?? '',
      paymentMethod: input.paymentStatus === 'paid' ? 'Cash' : 'Cash on Delivery',
      paymentStatus: input.paymentStatus,
      orderType: input.orderType,
      subtotal: priced.subtotal,
      total: priced.subtotal,
      items: priced.items,
    });
  }

  async updateStatus(userId: string, orderId: string, status: OrderStatus) {
    const current = await this.findOwned(userId, orderId);
    const allowed = allowedTransitions[current.status];
    if (!allowed.includes(status)) {
      throw new ConflictException(
        `Cannot change an order from ${current.status} to ${status}`,
      );
    }
    const storeId = await this.orders.findStoreId(userId);
    if (!storeId) throw new NotFoundException('Order not found');
    const updated = await this.orders.updateStatus(storeId, orderId, status);
    if (!updated) throw new NotFoundException('Order not found');
    return updated;
  }

  async availableRiders(userId: string) {
    const store = await this.paidRiderStore(userId);
    return { items: await this.orders.listAvailableRiders(store.id) };
  }

  async assignRider(userId: string, orderId: string, riderId: string | null) {
    const store = await this.paidRiderStore(userId);
    try {
      const updated = await this.orders.assignRider(store.id, orderId, riderId);
      if (!updated) throw new NotFoundException('Order or rider not found');
      return updated;
    } catch (error) {
      if (error instanceof Error && error.message === 'RIDER_UNAVAILABLE')
        throw new ConflictException('Choose an active rider.');
      if (error instanceof Error && error.message === 'ORDER_NOT_ASSIGNABLE')
        throw new ConflictException('This order can no longer be assigned.');
      if (error instanceof Error && error.message === 'PICKUP_ORDER')
        throw new ConflictException('Pickup orders do not need a rider.');
      throw error;
    }
  }

  async updateDeliveryStatus(
    userId: string,
    orderId: string,
    status: DeliveryStatus,
  ) {
    const store = await this.orders.findStoreAccess(userId);
    if (!store) throw new NotFoundException('Store not found');
    const current = await this.orders.findForStore(store.id, orderId);
    if (!current) throw new NotFoundException('Order not found');
    if (current.status === 'delivered')
      throw new ConflictException('Delivered orders cannot advance delivery.');
    const pickupCompletion =
      current.orderType === 'pickup' &&
      current.deliveryStatus === 'ready_for_pickup' &&
      status === 'delivered';
    const validPickupProgress =
      status !== 'picked_up_by_rider' &&
      status !== 'out_for_delivery' &&
      status !== 'delivered' &&
      allowedDeliveryTransitions[current.deliveryStatus].includes(status);
    const validProgress =
      current.orderType === 'pickup'
        ? pickupCompletion || validPickupProgress
        : allowedDeliveryTransitions[current.deliveryStatus].includes(status);
    if (!validProgress)
      throw new ConflictException(
        `Cannot change delivery from ${current.deliveryStatus} to ${status}`,
      );
    if (
      ['picked_up_by_rider', 'out_for_delivery', 'delivered'].includes(
        status,
      ) &&
      current.orderType !== 'pickup' &&
      !current.riderId
    )
      throw new ConflictException('Assign a rider before pickup.');
    const updated = await this.orders.updateDeliveryStatus(
      store.id,
      orderId,
      status,
    );
    if (!updated) throw new NotFoundException('Order not found');
    return updated;
  }

  private async paidRiderStore(userId: string) {
    const store = await this.orders.findStoreAccess(userId);
    if (!store) throw new NotFoundException('Store not found');
    if (
      store.subscription?.status !== 'active' ||
      !['Pro', 'Enterprise'].includes(store.subscription.plan.name)
    )
      throw new ForbiddenException(
        'Rider management is included in Pro and Enterprise.',
      );
    return store;
  }

  private async findOwned(userId: string, orderId: string) {
    const storeId = await this.orders.findStoreId(userId);
    const order = storeId
      ? await this.orders.findForStore(storeId, orderId)
      : null;
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }
}
