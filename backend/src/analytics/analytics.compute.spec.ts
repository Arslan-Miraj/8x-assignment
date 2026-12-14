import { buildAnalytics } from './analytics.compute.js';
import { resolveWindow } from './analytics.range.js';

const window = {
  from: new Date('2026-12-07T00:00:00.000Z'),
  to: new Date('2026-12-14T00:00:00.000Z'),
  previousFrom: new Date('2026-11-30T00:00:00.000Z'),
  previousTo: new Date('2026-12-07T00:00:00.000Z'),
};

function order(input: {
  at: string;
  status: 'delivered' | 'preparing' | 'new';
  total: string;
  phone: string;
  items?: Array<{ productId: string; productName: string; quantity: number; subtotal: string }>;
}) {
  return {
    customerPhone: input.phone,
    status: input.status,
    total: input.total,
    createdAt: new Date(input.at),
    items: input.items ?? [],
  };
}

const orders = [
  order({
    at: '2026-12-08T14:00:00.000Z',
    status: 'delivered',
    total: '850.00',
    phone: '+92 300 1234567',
    items: [{ productId: 'burger', productName: 'Classic Burger', quantity: 2, subtotal: '850.00' }],
  }),
  order({
    at: '2026-12-08T18:00:00.000Z',
    status: 'preparing',
    total: '100.00',
    phone: '+923001234567',
    items: [{ productId: 'fries', productName: 'Fries', quantity: 1, subtotal: '100.00' }],
  }),
  order({
    at: '2026-12-09T09:00:00.000Z',
    status: 'new',
    total: '50.00',
    phone: '123',
    items: [{ productId: 'fries', productName: 'Fries', quantity: 1, subtotal: '50.00' }],
  }),
  order({
    at: '2026-12-10T11:30:00.000Z',
    status: 'delivered',
    total: '200.00',
    phone: '+92 300 9999999',
    items: [{ productId: 'cake', productName: 'Cake', quantity: 1, subtotal: '200.00' }],
  }),
  order({
    at: '2026-12-01T12:00:00.000Z',
    status: 'delivered',
    total: '400.00',
    phone: '03001234567',
    items: [{ productId: 'burger', productName: 'Classic Burger', quantity: 1, subtotal: '400.00' }],
  }),
];

function report() {
  return buildAnalytics({
    window,
    bucket: 'day',
    orders,
    earlierPhones: ['+92-300-1234567'],
    catalog: [
      { id: 'burger', imageUrl: 'https://img.example/burger.jpg', collectionId: 'food', collectionName: 'Burgers' },
      { id: 'cake', imageUrl: null, collectionId: 'sweet', collectionName: 'Desserts' },
    ],
  });
}

describe('buildAnalytics', () => {
  it('counts every order toward revenue and product sales', () => {
    const result = report();

    expect(result.kpis.revenue).toEqual({ value: '1200.00', previous: '400.00', changePercent: 200 });
    expect(result.kpis.orders).toEqual({ value: '4', previous: '1', changePercent: 300 });
    expect(result.kpis.averageOrderValue).toEqual({ value: '300.00', previous: '400.00', changePercent: -25 });
    expect(result.kpis.deliveredOrders).toEqual({ value: '2', previous: '1', changePercent: 100 });
    expect(result.orders).toMatchObject({
      delivered: 2,
      averagePerDay: 0.6,
    });
    expect(result.products.map((product) => product.name)).toEqual(['Classic Burger', 'Cake', 'Fries']);
    expect(result.products[0]).toMatchObject({
      rank: 1,
      units: 2,
      revenue: '850.00',
      imageUrl: 'https://img.example/burger.jpg',
    });
    expect(result.collections).toEqual([
      { collectionId: 'food', name: 'Burgers', revenue: '850.00' },
      { collectionId: 'sweet', name: 'Desserts', revenue: '200.00' },
      { collectionId: null, name: 'No collection', revenue: '150.00' },
    ]);
  });

  it('matches guests by phone and skips numbers that cannot identify a person', () => {
    const result = report();

    expect(result.customers).toEqual({
      identifiable: true,
      totalUnique: 2,
      newCustomers: 1,
      returningCustomers: 1,
      repeatPurchaseRate: 50,
    });
  });

  it('says customer counts are unavailable when no order has a usable phone', () => {
    const result = buildAnalytics({
      window,
      bucket: 'day',
      orders: [order({ at: '2026-12-08T14:00:00.000Z', status: 'new', total: '10.00', phone: '12' })],
      earlierPhones: [],
      catalog: [],
    });

    expect(result.customers).toEqual({ identifiable: false });
  });

  it('groups orders by UTC weekday and hour', () => {
    const result = report();

    expect(result.timezone).toBe('UTC');
    expect(result.trends.byWeekday.find((row) => row.weekday === 'Tuesday')?.orders).toBe(2);
    expect(result.trends.byHour.find((row) => row.hour === 14)?.orders).toBe(1);
    expect(result.trends.peakWeekday).toBe('Tuesday');
    expect(result.trends.peakHour).toBe(9);
  });

  it('returns a point for every day in the range, including days with no revenue', () => {
    const result = report();

    expect(result.revenueSeries.points).toHaveLength(7);
    expect(result.revenueSeries.points[0]).toMatchObject({ label: '7 Dec', revenue: '0.00', previousRevenue: '0.00' });
    expect(result.revenueSeries.points[1]).toMatchObject({ label: '8 Dec', revenue: '950.00' });
  });
});

describe('resolveWindow', () => {
  const now = new Date('2026-12-13T15:00:00.000Z');

  it('uses the previous span of the same length', () => {
    const range = resolveWindow('7d', undefined, undefined, now);

    expect(range.from.toISOString()).toBe('2026-12-07T00:00:00.000Z');
    expect(range.to.toISOString()).toBe('2026-12-14T00:00:00.000Z');
    expect(range.previousFrom.toISOString()).toBe('2026-11-30T00:00:00.000Z');
    expect(range.previousTo.toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });

  it('rejects a custom range that is reversed or longer than 366 days', () => {
    expect(() => resolveWindow('custom', '2026-12-10', '2026-12-01', now)).toThrow(
      'The start date must be on or before the end date.',
    );
    expect(() => resolveWindow('custom', '2024-01-01', '2026-01-02', now)).toThrow(
      'Choose a range of 366 days or less.',
    );
    expect(() => resolveWindow('custom', '2026-02-31', '2026-03-01', now)).toThrow('Use dates as YYYY-MM-DD.');
  });
});
