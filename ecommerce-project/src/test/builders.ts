import {
  cartItemWithProductSchema,
  deliveryOptionWithDateSchema,
  orderWithProductsSchema,
  paymentSummarySchema,
  productSchema,
  type CartItemWithProduct,
  type DeliveryOptionWithDate,
  type OrderWithProducts,
  type PaymentSummary,
  type Product,
} from 'shared';

// Test data builders (05-test-plan.md, Shared test helpers).
// Each returns a valid object, and takes overrides for the fields a test cares about:
//   makeProduct({ priceCents: 0 })
// Every result is checked against its schema, so test data can't drift from what the API really sends.

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return productSchema.parse({
    id: 'e43638ce-6aa0-4b85-b27f-e1d07eb678c6',
    image: 'images/products/athletic-cotton-socks-6-pairs.jpg',
    name: 'Black and Gray Athletic Cotton Socks - 6 Pairs',
    rating: { stars: 4.5, count: 87 },
    priceCents: 1090,
    keywords: ['socks', 'sports', 'apparel'],
    ...overrides,
  });
}

export function makeDeliveryOption(overrides: Partial<DeliveryOptionWithDate> = {}): DeliveryOptionWithDate {
  return deliveryOptionWithDateSchema.parse({
    id: '1',
    deliveryDays: 7,
    priceCents: 0,
    estimatedDeliveryTimeMs: Date.UTC(2026, 0, 8),
    ...overrides,
  });
}

export function makeCartItem(overrides: Partial<CartItemWithProduct> = {}): CartItemWithProduct {
  const product = overrides.product ?? makeProduct();
  return cartItemWithProductSchema.parse({
    productId: product.id,
    quantity: 1,
    deliveryOptionId: '1',
    product,
    ...overrides,
  });
}

export function makePaymentSummary(overrides: Partial<PaymentSummary> = {}): PaymentSummary {
  return paymentSummarySchema.parse({
    totalItems: 1,
    productCostCents: 1090,
    shippingCostCents: 0,
    totalCostBeforeTaxCents: 1090,
    taxCents: 109,
    totalCostCents: 1199,
    ...overrides,
  });
}

export function makeOrder(overrides: Partial<OrderWithProducts> = {}): OrderWithProducts {
  const product = makeProduct();
  return orderWithProductsSchema.parse({
    id: '27cba69d-4c3d-4098-b42d-ac7fa62b7664',
    orderTimeMs: Date.UTC(2026, 0, 1),
    totalCostCents: 1199,
    products: [
      {
        productId: product.id,
        quantity: 1,
        estimatedDeliveryTimeMs: Date.UTC(2026, 0, 8),
        product,
      },
    ],
    ...overrides,
  });
}
