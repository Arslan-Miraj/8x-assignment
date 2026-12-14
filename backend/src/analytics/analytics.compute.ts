import type { OrderStatus } from '../orders/orders.schemas.js';
import type { AnalyticsBucket } from './analytics.schemas.js';
import { addUtcDays, startOfUtcDay, type AnalyticsWindow } from './analytics.range.js';

const orderStatuses = [
  'new',
  'preparing',
  'ready_to_pick',
  'ready_to_deliver',
  'delivered',
] as const satisfies readonly OrderStatus[];

const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export type AnalyticsOrder = {
  customerPhone: string;
  status: OrderStatus;
  total: string;
  createdAt: Date;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    subtotal: string;
  }>;
};

export type AnalyticsCatalogProduct = {
  id: string;
  imageUrl: string | null;
  collectionId: string | null;
  collectionName: string | null;
};

export type Metric = {
  value: string;
  previous: string;
  changePercent: number | null;
};

export function buildAnalytics(input: {
  window: AnalyticsWindow;
  bucket: AnalyticsBucket;
  orders: AnalyticsOrder[];
  earlierPhones: string[];
  catalog: AnalyticsCatalogProduct[];
}) {
  const current = input.orders.filter((order) => inRange(order.createdAt, input.window.from, input.window.to));
  const previous = input.orders.filter((order) =>
    inRange(order.createdAt, input.window.previousFrom, input.window.previousTo),
  );
  const currentRevenue = sumMoney(current.map((order) => order.total));
  const previousRevenue = sumMoney(previous.map((order) => order.total));
  const currentDelivered = current.filter((order) => order.status === 'delivered').length;
  const previousDelivered = previous.filter((order) => order.status === 'delivered').length;

  const statusCounts = Object.fromEntries(orderStatuses.map((status) => [status, 0])) as Record<
    OrderStatus,
    number
  >;
  for (const order of current) statusCounts[order.status] += 1;

  const dayCount = Math.max(1, Math.round((input.window.to.getTime() - input.window.from.getTime()) / 86_400_000));

  return {
    timezone: 'UTC' as const,
    range: {
      from: input.window.from.toISOString(),
      to: input.window.to.toISOString(),
      previousFrom: input.window.previousFrom.toISOString(),
      previousTo: input.window.previousTo.toISOString(),
    },
    kpis: {
      revenue: moneyMetric(currentRevenue, previousRevenue),
      orders: countMetric(current.length, previous.length),
      averageOrderValue: moneyMetric(
        average(currentRevenue, current.length),
        average(previousRevenue, previous.length),
      ),
      deliveredOrders: countMetric(currentDelivered, previousDelivered),
    },
    revenueSeries: {
      bucket: input.bucket,
      points: revenuePoints(input.bucket, input.window, current, previous),
    },
    orders: {
      delivered: statusCounts.delivered,
      statusCounts,
      averagePerDay: Math.round((current.length / dayCount) * 10) / 10,
    },
    products: rankProducts(current, input.catalog),
    collections: collectionRevenue(current, input.catalog),
    customers: customerMetrics(current, input.earlierPhones),
    trends: trends(current),
  };
}

function inRange(date: Date, from: Date, to: Date) {
  const time = date.getTime();
  return time >= from.getTime() && time < to.getTime();
}

export function toPaisa(amount: string) {
  const negative = amount.trim().startsWith('-');
  const [whole, fraction = '00'] = amount.trim().replace('-', '').split('.');
  const value = Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));
  return negative ? -value : value;
}

function toMoney(paisa: number) {
  const sign = paisa < 0 ? '-' : '';
  const abs = Math.abs(Math.round(paisa));
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function sumMoney(amounts: string[]) {
  return amounts.reduce((total, amount) => total + toPaisa(amount), 0);
}

function average(total: number, count: number) {
  if (count === 0) return 0;
  return Math.round(total / count);
}

function changePercent(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function moneyMetric(currentPaisa: number, previousPaisa: number): Metric {
  return {
    value: toMoney(currentPaisa),
    previous: toMoney(previousPaisa),
    changePercent: changePercent(currentPaisa, previousPaisa),
  };
}

function countMetric(current: number, previous: number): Metric {
  return {
    value: String(current),
    previous: String(previous),
    changePercent: changePercent(current, previous),
  };
}

function revenuePoints(
  bucket: AnalyticsBucket,
  window: AnalyticsWindow,
  current: AnalyticsOrder[],
  previous: AnalyticsOrder[],
) {
  const currentStarts = bucketStarts(bucket, window.from, window.to);
  const previousStarts = bucketStarts(bucket, window.previousFrom, window.previousTo);
  const length = Math.max(currentStarts.length, previousStarts.length);
  const currentTotals = bucketTotals(bucket, currentStarts, current);
  const previousTotals = bucketTotals(bucket, previousStarts, previous);
  const points = [];
  for (let index = 0; index < length; index += 1) {
    const start = currentStarts[index] ?? previousStarts[index];
    points.push({
      start: start.toISOString(),
      label: bucketLabel(start, bucket),
      revenue: toMoney(currentTotals[index] ?? 0),
      previousRevenue: toMoney(previousTotals[index] ?? 0),
    });
  }
  return points;
}

function bucketStarts(bucket: AnalyticsBucket, from: Date, to: Date) {
  const starts: Date[] = [];
  if (bucket === 'month') {
    let cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
    while (cursor.getTime() < to.getTime()) {
      starts.push(cursor);
      cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
    }
    return starts.length > 0 ? starts : [startOfUtcDay(from)];
  }
  const step = bucket === 'week' ? 7 : 1;
  for (let cursor = startOfUtcDay(from); cursor.getTime() < to.getTime(); cursor = addUtcDays(cursor, step)) {
    starts.push(cursor);
  }
  return starts;
}

function bucketTotals(bucket: AnalyticsBucket, starts: Date[], orders: AnalyticsOrder[]) {
  const totals = starts.map(() => 0);
  for (const order of orders) {
    const index = bucketIndex(bucket, starts, order.createdAt);
    if (index >= 0) totals[index] += toPaisa(order.total);
  }
  return totals;
}

function bucketIndex(bucket: AnalyticsBucket, starts: Date[], createdAt: Date) {
  if (bucket === 'month') {
    const month = Date.UTC(createdAt.getUTCFullYear(), createdAt.getUTCMonth(), 1);
    return starts.findIndex((start) => start.getTime() === month);
  }
  let index = -1;
  for (let position = 0; position < starts.length; position += 1) {
    if (starts[position].getTime() <= createdAt.getTime()) index = position;
  }
  return index;
}

function bucketLabel(start: Date, bucket: AnalyticsBucket) {
  const month = monthNames[start.getUTCMonth()];
  if (bucket === 'month') return `${month} ${start.getUTCFullYear()}`;
  return `${start.getUTCDate()} ${month}`;
}

function rankProducts(orders: AnalyticsOrder[], catalog: AnalyticsCatalogProduct[]) {
  const byId = new Map(catalog.map((product) => [product.id, product]));
  const totals = new Map<string, { name: string; units: number; revenue: number }>();
  for (const order of orders) {
    for (const item of order.items) {
      const current = totals.get(item.productId) ?? { name: item.productName, units: 0, revenue: 0 };
      current.units += item.quantity;
      current.revenue += toPaisa(item.subtotal);
      if (!current.name) current.name = item.productName;
      totals.set(item.productId, current);
    }
  }
  return [...totals.entries()]
    .sort((left, right) => right[1].revenue - left[1].revenue || right[1].units - left[1].units || left[1].name.localeCompare(right[1].name))
    .slice(0, 20)
    .map(([productId, row], index) => {
      const product = byId.get(productId);
      return {
        rank: index + 1,
        productId,
        name: row.name,
        imageUrl: product?.imageUrl ?? null,
        units: row.units,
        revenue: toMoney(row.revenue),
      };
    });
}

function collectionRevenue(orders: AnalyticsOrder[], catalog: AnalyticsCatalogProduct[]) {
  const byId = new Map(catalog.map((product) => [product.id, product]));
  const totals = new Map<string, { collectionId: string | null; name: string; revenue: number }>();
  for (const order of orders) {
    for (const item of order.items) {
      const product = byId.get(item.productId);
      const collectionId = product?.collectionId ?? null;
      const name = product?.collectionName ?? 'No collection';
      const key = collectionId ?? 'none';
      const current = totals.get(key) ?? { collectionId, name, revenue: 0 };
      current.revenue += toPaisa(item.subtotal);
      totals.set(key, current);
    }
  }
  return [...totals.values()]
    .sort((left, right) => right.revenue - left.revenue || left.name.localeCompare(right.name))
    .map((row) => ({
      collectionId: row.collectionId,
      name: row.name,
      revenue: toMoney(row.revenue),
    }));
}

export function phoneKey(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 ? digits : null;
}

function customerMetrics(orders: AnalyticsOrder[], earlierPhones: string[]) {
  const earlier = new Set(earlierPhones.map(phoneKey).filter((phone): phone is string => phone !== null));
  const counts = new Map<string, number>();
  for (const order of orders) {
    const phone = phoneKey(order.customerPhone);
    if (!phone) continue;
    counts.set(phone, (counts.get(phone) ?? 0) + 1);
  }
  if (counts.size === 0) {
    return { identifiable: false as const };
  }
  let returning = 0;
  let repeat = 0;
  for (const [phone, count] of counts) {
    if (earlier.has(phone)) returning += 1;
    if (count >= 2) repeat += 1;
  }
  const totalUnique = counts.size;
  const newCustomers = totalUnique - returning;
  return {
    identifiable: true as const,
    totalUnique,
    newCustomers,
    returningCustomers: returning,
    repeatPurchaseRate: Math.round((repeat / totalUnique) * 1000) / 10,
  };
}

function trends(orders: AnalyticsOrder[]) {
  const byWeekday = weekdays.map((weekday) => ({ weekday, orders: 0 }));
  const byHour = Array.from({ length: 24 }, (_, hour) => ({ hour, orders: 0 }));
  for (const order of orders) {
    const mondayIndex = (order.createdAt.getUTCDay() + 6) % 7;
    byWeekday[mondayIndex].orders += 1;
    byHour[order.createdAt.getUTCHours()].orders += 1;
  }
  if (orders.length === 0) {
    return { byWeekday, byHour, peakWeekday: null, peakHour: null };
  }
  const peakWeekday = byWeekday.reduce((best, row) => (row.orders > best.orders ? row : best)).weekday;
  const peakHour = byHour.reduce((best, row) => (row.orders > best.orders ? row : best)).hour;
  return { byWeekday, byHour, peakWeekday, peakHour };
}
