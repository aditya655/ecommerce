import { z } from 'zod';
import { productSchema } from './product';

// Largest quantity of one product in the cart (the "10+" box allows up to 999).
export const MAX_QUANTITY = 999;

const quantity = z.number().int().min(1).max(MAX_QUANTITY);

// One line in the cart (GET /api/cart-items).
export const cartItemSchema = z.object({
  productId: z.string(),
  quantity,
  deliveryOptionId: z.string(),
});

// With ?expand=product the server includes the whole product.
export const cartItemWithProductSchema = cartItemSchema.extend({
  product: productSchema,
});

export const cartItemWithProductListSchema = z.array(cartItemWithProductSchema);

// Request bodies.
// POST /api/cart-items
export const addToCartSchema = z.object({
  productId: z.string(),
  quantity,
});

// PUT /api/cart-items/:productId (change the quantity, the delivery option, or both)
export const updateCartItemSchema = z
  .object({
    quantity: quantity.optional(),
    deliveryOptionId: z.string().optional(),
  })
  .refine((body) => body.quantity !== undefined || body.deliveryOptionId !== undefined, {
    message: 'Send a quantity, a deliveryOptionId, or both',
  });

export type CartItem = z.infer<typeof cartItemSchema>;
export type CartItemWithProduct = z.infer<typeof cartItemWithProductSchema>;
export type AddToCartBody = z.infer<typeof addToCartSchema>;
export type UpdateCartItemBody = z.infer<typeof updateCartItemSchema>;
