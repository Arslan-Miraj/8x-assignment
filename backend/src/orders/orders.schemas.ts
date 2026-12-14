import { z } from 'zod';
import { slugSchema } from '../stores/stores.schemas.js';

export const orderStatuses = [
  'new',
  'preparing',
  'ready_to_pick',
  'ready_to_deliver',
  'delivered',
] as const;
export const orderTypes = ['delivery', 'pickup'] as const;
export const orderPaymentStatuses = ['paid', 'unpaid'] as const;

export const orderStatusSchema = z.enum(orderStatuses);

export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderIdSchema = z.uuid();

export const listOrdersQuerySchema = z.strictObject({
  status: orderStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;

export const updateOrderStatusSchema = z.strictObject({
  status: orderStatusSchema,
});

export const assignRiderSchema = z.strictObject({
  riderId: z.uuid().nullable(),
});
export type AssignRiderInput = z.infer<typeof assignRiderSchema>;
export const deliveryStatuses = [
  'order_confirmed',
  'preparing',
  'ready_for_pickup',
  'picked_up_by_rider',
  'out_for_delivery',
  'delivered',
] as const;
export const deliveryStatusSchema = z.enum(deliveryStatuses);
export const updateDeliveryStatusSchema = z.strictObject({
  status: deliveryStatusSchema,
});
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>;

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const placeOrderItemSchema = z.strictObject({
  productId: z.uuid(),
  variantId: z.uuid().nullable(),
  choiceIds: z.array(z.uuid()).max(20),
  quantity: z.number().int().min(1).max(99),
});

export const placeOrderSchema = z.strictObject({
  slug: slugSchema,
  customerName: z.string().trim().min(1).max(80),
  customerPhone: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[\d+\s()-]+$/)
    .refine((value) => /\d/.test(value), 'Enter a valid phone number.'),
  deliveryAddress: z.string().trim().min(1).max(300),
  items: z.array(placeOrderItemSchema).min(1).max(30),
});

export const createSellerOrderSchema = placeOrderSchema
  .omit({ slug: true })
  .extend({
    orderType: z.enum(orderTypes),
    paymentStatus: z.enum(orderPaymentStatuses),
    deliveryAddress: z.string().trim().max(300),
    customerAddress: z.string().trim().max(300).optional(),
  })
  .superRefine((input, context) => {
    if (input.orderType === 'delivery' && !input.deliveryAddress) {
      context.addIssue({
        code: 'custom',
        path: ['deliveryAddress'],
        message: 'Enter a delivery address.',
      });
    }
    if (input.orderType === 'pickup' && input.deliveryAddress) {
      context.addIssue({
        code: 'custom',
        path: ['deliveryAddress'],
        message: 'Pickup orders do not use a delivery address.',
      });
    }
  });

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
export type CreateSellerOrderInput = z.infer<typeof createSellerOrderSchema>;
export type OrderType = (typeof orderTypes)[number];

export const allowedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  new: ['preparing'],
  preparing: ['ready_to_pick', 'ready_to_deliver'],
  ready_to_pick: ['delivered'],
  ready_to_deliver: ['delivered'],
  delivered: [],
};

export const allowedDeliveryTransitions: Record<
  DeliveryStatus,
  readonly DeliveryStatus[]
> = {
  order_confirmed: ['preparing'],
  preparing: ['ready_for_pickup'],
  ready_for_pickup: ['picked_up_by_rider'],
  picked_up_by_rider: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: [],
};
