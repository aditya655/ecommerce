import { z } from 'zod';

// One product in the catalog (GET /api/products).
// Zod drops fields that aren't listed here (createdAt, updatedAt), so the frontend never relies on them.
export const productSchema = z.object({
  id: z.string(),
  image: z.string(),
  name: z.string(),
  rating: z.object({
    stars: z.number().min(0).max(5),
    count: z.number().int().nonnegative(),
  }),
  priceCents: z.number().int().nonnegative(),
  // Extra search words; some products have none.
  keywords: z.array(z.string()).optional(),
});

export const productListSchema = z.array(productSchema);

export type Product = z.infer<typeof productSchema>;
