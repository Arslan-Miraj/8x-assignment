import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrdersRepository } from './orders.repository.js';

const money = (value: string) => ({ toFixed: () => value });

function orderRow() {
  return {
    id: 'order-1',
    orderNumber: '2',
    customerName: 'Sana Ali',
    customerPhone: '03259854427',
    deliveryAddress: 'SA Gardens',
    subtotal: money('850.00'),
    total: money('850.00'),
    paymentMethod: 'Cash on Delivery',
    paymentStatus: 'unpaid',
    orderType: 'delivery',
    status: 'new',
    createdAt: new Date('2026-12-13T09:00:00.000Z'),
    updatedAt: new Date('2026-12-13T09:00:00.000Z'),
    store: { name: 'Cheesy Bites' },
    items: [],
  };
}

describe('OrdersRepository.createGuestOrder', () => {
  const tx = {
    customer: { upsert: vi.fn() },
    order: {
      count: vi.fn().mockResolvedValue(1),
      create: vi.fn().mockResolvedValue(orderRow()),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx)),
  };
  const repository = new OrdersRepository(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.$transaction.mockImplementation(async (callback) => callback(tx));
    tx.order.count.mockResolvedValue(1);
    tx.order.create.mockResolvedValue(orderRow());
  });

  it('saves one customer for the store, keyed by WhatsApp number', async () => {
    await repository.createGuestOrder({
      storeId: 'store-1',
      customerName: 'Sana Ali',
      customerPhone: '0325-985-4427',
      deliveryAddress: 'SA Gardens',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'unpaid',
      orderType: 'delivery',
      subtotal: '850.00',
      total: '850.00',
      items: [],
    });

    expect(tx.customer.upsert).toHaveBeenCalledWith({
      where: { storeId_phoneKey: { storeId: 'store-1', phoneKey: '923259854427' } },
      create: {
        storeId: 'store-1',
        name: 'Sana Ali',
        whatsappNumber: '0325-985-4427',
        phoneKey: '923259854427',
        address: 'SA Gardens',
      },
      update: {
        name: 'Sana Ali',
        whatsappNumber: '0325-985-4427',
        address: 'SA Gardens',
      },
    });
  });

  it('does not write the customer onto another store', async () => {
    await repository.createGuestOrder({
      storeId: 'store-2',
      customerName: 'Sana Ali',
      customerPhone: '+92 325 9854427',
      deliveryAddress: 'Other street',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'unpaid',
      orderType: 'delivery',
      subtotal: '100.00',
      total: '100.00',
      items: [],
    });

    expect(tx.customer.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { storeId_phoneKey: { storeId: 'store-2', phoneKey: '923259854427' } },
      }),
    );
    expect(tx.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ storeId: 'store-2' }),
      }),
    );
  });

  it('saves a pickup customer address without putting it on the order', async () => {
    await repository.createGuestOrder({
      storeId: 'store-1',
      customerName: 'Sana Ali',
      customerPhone: '03259854427',
      deliveryAddress: '',
      customerAddress: 'SA Gardens',
      paymentMethod: 'Cash',
      paymentStatus: 'paid',
      orderType: 'pickup',
      subtotal: '850.00',
      total: '850.00',
      items: [],
    });

    expect(tx.customer.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ address: 'SA Gardens' }),
        update: expect.objectContaining({ address: 'SA Gardens' }),
      }),
    );
    expect(tx.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ deliveryAddress: '', orderType: 'pickup' }),
      }),
    );
  });

  it('retries only an order-number clash', async () => {
    const clash = new Prisma.PrismaClientKnownRequestError('Unique', { code: 'P2002', clientVersion: 'test' });
    tx.order.create.mockRejectedValueOnce(clash).mockResolvedValueOnce(orderRow());

    await repository.createGuestOrder({
      storeId: 'store-1',
      customerName: 'Sana Ali',
      customerPhone: '03259854427',
      deliveryAddress: 'SA Gardens',
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'unpaid',
      orderType: 'delivery',
      subtotal: '850.00',
      total: '850.00',
      items: [],
    });

    expect(tx.customer.upsert).toHaveBeenCalledTimes(2);
    expect(tx.order.create).toHaveBeenCalledTimes(2);
  });
});
