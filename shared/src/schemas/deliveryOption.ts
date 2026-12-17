import { z } from 'zod';

// One shipping choice at checkout (GET /api/delivery-options).
export const deliveryOptionSchema = z.object({
  id: z.string(),
  deliveryDays: z.number().int().positive(),
  priceCents: z.number().int().nonnegative(),
});

// With ?expand=estimatedDeliveryTime the server also sends the arrival time.
export const deliveryOptionWithDateSchema = deliveryOptionSchema.extend({
  estimatedDeliveryTimeMs: z.number(),
});

export const deliveryOptionWithDateListSchema = z.array(deliveryOptionWithDateSchema);

export type DeliveryOption = z.infer<typeof deliveryOptionSchema>;
export type DeliveryOptionWithDate = z.infer<typeof deliveryOptionWithDateSchema>;
