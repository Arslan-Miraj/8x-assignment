import { BadRequestException } from '@nestjs/common';
import type { AnalyticsPreset } from './analytics.schemas.js';

export type AnalyticsWindow = {
  from: Date;
  to: Date;
  previousFrom: Date;
  previousTo: Date;
};

const dayMs = 24 * 60 * 60 * 1000;

export function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function addUtcDays(date: Date, days: number) {
  return new Date(date.getTime() + days * dayMs);
}

export function parseUtcDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function resolveWindow(
  preset: AnalyticsPreset,
  fromText: string | undefined,
  toText: string | undefined,
  now: Date,
): AnalyticsWindow {
  const today = startOfUtcDay(now);
  const tomorrow = addUtcDays(today, 1);
  let from: Date;
  let to: Date;

  if (preset === 'today') {
    from = today;
    to = tomorrow;
  } else if (preset === '7d') {
    from = addUtcDays(today, -6);
    to = tomorrow;
  } else if (preset === '30d') {
    from = addUtcDays(today, -29);
    to = tomorrow;
  } else if (preset === '90d') {
    from = addUtcDays(today, -89);
    to = tomorrow;
  } else {
    from = parseUtcDate(fromText ?? '') ?? invalidDate();
    const endDay = parseUtcDate(toText ?? '') ?? invalidDate();
    if (from.getTime() > endDay.getTime()) {
      throw new BadRequestException('The start date must be on or before the end date.');
    }
    to = addUtcDays(endDay, 1);
    const days = (to.getTime() - from.getTime()) / dayMs;
    if (days > 366) {
      throw new BadRequestException('Choose a range of 366 days or less.');
    }
  }

  const length = to.getTime() - from.getTime();
  return {
    from,
    to,
    previousFrom: new Date(from.getTime() - length),
    previousTo: from,
  };
}

function invalidDate(): never {
  throw new BadRequestException('Use dates as YYYY-MM-DD.');
}
