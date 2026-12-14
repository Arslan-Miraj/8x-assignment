import { createSellerOrderSchema } from './orders.schemas.js';

const item = {
  productId: '11111111-1111-4111-8111-111111111111',
  variantId: null,
  choiceIds: [],
  quantity: 1,
};

describe('createSellerOrderSchema', () => {
  it('requires a delivery address for a delivery order', () => {
    const result = createSellerOrderSchema.safeParse({
      customerName: 'Sana Ali',
      customerPhone: '03259854427',
      deliveryAddress: '',
      orderType: 'delivery',
      paymentStatus: 'paid',
      items: [item],
    });

    expect(result.success).toBe(false);
  });

  it('accepts a pickup order with a customer address and an empty delivery address', () => {
    const result = createSellerOrderSchema.safeParse({
      customerName: 'Sana Ali',
      customerPhone: '03259854427',
      deliveryAddress: '',
      customerAddress: 'SA Gardens',
      orderType: 'pickup',
      paymentStatus: 'paid',
      items: [item],
    });

    expect(result.success).toBe(true);
  });
});
