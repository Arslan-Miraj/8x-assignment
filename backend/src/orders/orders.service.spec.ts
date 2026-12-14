import { ConflictException, NotFoundException } from '@nestjs/common';
import { priceOrderItems } from './order-pricing.js';
import { OrdersRepository, type SellerOrder } from './orders.repository.js';
import { OrdersService } from './orders.service.js';
import type { OrderStatus, PlaceOrderInput } from './orders.schemas.js';

const order = (status: OrderStatus): SellerOrder => ({
  id: 'order-1',
  orderNumber: '1001',
  storeName: 'Ayesha Atelier',
  customerName: 'Sana',
  customerPhone: '03001234567',
  deliveryAddress: '12 Mall Road, Lahore',
  subtotal: '1500.00',
  total: '1500.00',
  paymentMethod: 'Cash on Delivery',
  paymentStatus: 'unpaid',
  status,
  createdAt: '2026-12-12T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
  items: [],
});

describe('OrdersService', () => {
  const repository = {
    findStoreId: vi.fn(),
    list: vi.fn(),
    findForStore: vi.fn(),
    updateStatus: vi.fn(),
    findPublishedStore: vi.fn(),
    findOrderProducts: vi.fn(),
    createGuestOrder: vi.fn(),
  };
  const service = new OrdersService(repository as unknown as OrdersRepository);

  beforeEach(() => {
    vi.clearAllMocks();
    repository.findStoreId.mockResolvedValue('store-1');
  });

  it('returns an empty page when the seller has no store', async () => {
    repository.findStoreId.mockResolvedValue(null);

    await expect(service.list('user-1', { page: 1, pageSize: 20 })).resolves.toEqual({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    expect(repository.list).not.toHaveBeenCalled();
  });

  it('hides line items on the list', async () => {
    repository.list.mockResolvedValue({
      items: [order('new')],
      page: 1,
      pageSize: 20,
      total: 1,
    });

    const page = await service.list('user-1', { page: 1, pageSize: 20 });

    expect(page.items[0]).not.toHaveProperty('items');
    expect(page.total).toBe(1);
  });

  it('starts preparing a new order and rejects a skipped step', async () => {
    repository.findForStore.mockResolvedValue(order('new'));
    repository.updateStatus.mockResolvedValue(order('preparing'));

    await expect(service.updateStatus('user-1', 'order-1', 'preparing')).resolves.toMatchObject({
      status: 'preparing',
    });

    repository.findForStore.mockResolvedValue(order('new'));
    await expect(service.updateStatus('user-1', 'order-1', 'delivered')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('does not reveal an order from another store', async () => {
    repository.findForStore.mockResolvedValue(null);

    await expect(service.get('user-1', 'order-1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('prices the order from the store product and ignores a missing cross-store product', () => {
    const priced = priceOrderItems(
      [{ productId: 'product-1', variantId: 'variant-1', choiceIds: ['choice-1'], quantity: 2 }],
      [
        {
          id: 'product-1',
          name: 'Classic Burger',
          price: '100.00',
          isAvailable: true,
          variants: [{ id: 'variant-1', name: 'Large', price: '850.00', isAvailable: true }],
          groups: [
            {
              name: 'Sauce',
              selectionType: 'SINGLE',
              isRequired: false,
              minSelections: 0,
              maxSelections: 1,
              choices: [{ id: 'choice-1', name: 'Cheese', priceAdjustment: '50.00', isAvailable: true }],
            },
          ],
        },
      ],
    );

    expect(priced).toEqual({
      subtotal: '1800.00',
      items: [
        {
          productId: 'product-1',
          productName: 'Classic Burger',
          variantDescription: 'Large / Cheese',
          unitPrice: '900.00',
          quantity: 2,
          subtotal: '1800.00',
        },
      ],
    });
    expect(() =>
      priceOrderItems(
        [{ productId: 'other-store', variantId: null, choiceIds: [], quantity: 1 }],
        [],
      ),
    ).toThrow('A product in this order is not available.');
  });

  it('does not create an order when the store is closed', async () => {
    repository.findPublishedStore.mockResolvedValue({ id: 'store-1', isOpen: false });

    await expect(service.place(guestOrder())).rejects.toBeInstanceOf(ConflictException);
    expect(repository.createGuestOrder).not.toHaveBeenCalled();
  });

  it('saves a cash on delivery order at the server price', async () => {
    repository.findPublishedStore.mockResolvedValue({ id: 'store-1', isOpen: true });
    repository.findOrderProducts.mockResolvedValue([
      {
        id: 'product-1',
        name: 'Classic Burger',
        price: '850.00',
        isAvailable: true,
        variants: [],
        groups: [],
      },
    ]);
    repository.createGuestOrder.mockResolvedValue(order('new'));

    await service.place(guestOrder());

    expect(repository.createGuestOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        storeId: 'store-1',
        subtotal: '1700.00',
        total: '1700.00',
        items: [expect.objectContaining({ unitPrice: '850.00', quantity: 2, subtotal: '1700.00' })],
      }),
    );
  });
});

function guestOrder(): PlaceOrderInput {
  return {
    slug: 'cheesy-bites',
    customerName: 'Sana',
    customerPhone: '03001234567',
    deliveryAddress: '12 Mall Road, Lahore',
    items: [{ productId: 'product-1', variantId: null, choiceIds: [], quantity: 2 }],
  };
}
