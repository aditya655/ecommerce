import { z } from 'zod';
import { productSchema } from './product';

// One line in an order.
export const orderProductSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().min(1),
  estimatedDeliveryTimeMs: z.number(),
});

export const orderProductWithProductSchema = orderProductSchema.extend({
  product: productSchema,
});

// One order (GET /api/orders, GET /api/orders/:id).
export const orderSchema = z.object({
  id: z.string(),
  orderTimeMs: z.number(),
  totalCostCents: z.number().int().nonnegative(),
  products: z.array(orderProductSchema),
});

// With ?expand=products every line includes its whole product.
export const orderWithProductsSchema = orderSchema.extend({
  products: z.array(orderProductWithProductSchema),
});

export const orderWithProductsListSchema = z.array(orderWithProductsSchema);

export type OrderProduct = z.infer<typeof orderProductSchema>;
export type OrderProductWithProduct = z.infer<typeof orderProductWithProductSchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderWithProducts = z.infer<typeof orderWithProductsSchema>;
