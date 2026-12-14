import { BadRequestException } from '@nestjs/common';

type Money = { toString(): string } | string | number;

export type OrderLineRequest = {
  productId: string;
  variantId: string | null;
  choiceIds: string[];
  quantity: number;
};

export type OrderProductRow = {
  id: string;
  name: string;
  price: Money;
  isAvailable: boolean;
  variants: Array<{ id: string; name: string; price: Money; isAvailable: boolean }>;
  groups: Array<{
    name: string;
    selectionType: 'SINGLE' | 'MULTIPLE';
    isRequired: boolean;
    minSelections: number;
    maxSelections: number | null;
    choices: Array<{ id: string; name: string; priceAdjustment: Money; isAvailable: boolean }>;
  }>;
};

export type PricedOrderItem = {
  productId: string;
  productName: string;
  variantDescription: string | null;
  unitPrice: string;
  quantity: number;
  subtotal: string;
};

export function priceOrderItems(lines: OrderLineRequest[], products: OrderProductRow[]) {
  const byId = new Map(products.map((product) => [product.id, product]));
  const items = lines.map((line) => priceLine(line, byId.get(line.productId)));
  const subtotal = fromCents(items.reduce((sum, item) => sum + cents(item.subtotal), 0));
  return { items, subtotal };
}

function priceLine(line: OrderLineRequest, product: OrderProductRow | undefined): PricedOrderItem {
  if (!product || !product.isAvailable) {
    throw new BadRequestException('A product in this order is not available.');
  }
  if (new Set(line.choiceIds).size !== line.choiceIds.length) {
    throw new BadRequestException('A choice in this order is not available.');
  }

  let unitCents = cents(product.price);
  const parts: string[] = [];
  if (product.variants.length > 0) {
    const variant = product.variants.find((item) => item.id === line.variantId);
    if (!variant || !variant.isAvailable) {
      throw new BadRequestException('Choose an available option.');
    }
    unitCents = cents(variant.price);
    parts.push(variant.name);
  } else if (line.variantId) {
    throw new BadRequestException('Choose an available option.');
  }

  const choices = product.groups.flatMap((group) => group.choices.map((choice) => ({ ...choice, group })));
  for (const choiceId of line.choiceIds) {
    const choice = choices.find((item) => item.id === choiceId);
    if (!choice || !choice.isAvailable) {
      throw new BadRequestException('A choice in this order is not available.');
    }
    unitCents += cents(choice.priceAdjustment);
    parts.push(choice.name);
  }

  for (const group of product.groups) {
    const selected = line.choiceIds.filter((id) => group.choices.some((choice) => choice.id === id)).length;
    const minimum = group.isRequired ? Math.max(group.minSelections, 1) : group.minSelections;
    const maximum = group.selectionType === 'SINGLE' ? 1 : group.maxSelections;
    if (selected < minimum || (maximum !== null && selected > maximum)) {
      throw new BadRequestException(`Choose ${group.name}.`);
    }
  }

  return {
    productId: product.id,
    productName: product.name,
    variantDescription: parts.length > 0 ? parts.join(' / ') : null,
    unitPrice: fromCents(unitCents),
    quantity: line.quantity,
    subtotal: fromCents(unitCents * line.quantity),
  };
}

function cents(value: Money) {
  const [whole, fraction = ''] = String(value).split('.');
  const sign = whole.startsWith('-') ? -1 : 1;
  const digits = whole.replace('-', '');
  return sign * (Number(digits) * 100 + Number((fraction + '00').slice(0, 2)));
}

function fromCents(value: number) {
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  return `${sign}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
}
