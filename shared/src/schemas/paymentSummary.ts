import { z } from 'zod';

const cents = z.number().int().nonnegative();

// Totals for the checkout page (GET /api/payment-summary).
export const paymentSummarySchema = z.object({
  totalItems: z.number().int().nonnegative(),
  productCostCents: cents,
  shippingCostCents: cents,
  totalCostBeforeTaxCents: cents,
  taxCents: cents,
  totalCostCents: cents,
});

export type PaymentSummary = z.infer<typeof paymentSummarySchema>;
