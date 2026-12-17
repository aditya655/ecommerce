import { test, expect } from '@playwright/test';

// RG-1 (05-test-plan.md): the v1 journey still works.
// Written before the TypeScript migration as a safety net: it must pass after every migration step.

const PRODUCT = 'Black and Gray Athletic Cotton Socks - 6 Pairs';

test.beforeEach(async ({ request }) => {
  // Put the backend back to its starting data: default products, an empty cart.
  const response = await request.post('http://localhost:3000/api/reset');
  expect(response.ok()).toBeTruthy();
});

test('RG-1: search, add to cart, check out, see the order and track it', async ({ page }) => {
  // Homepage, then search.
  await page.goto('/');
  await expect(page.getByTestId('product-container').first()).toBeVisible();
  await page.getByLabel('Search products').fill('socks');
  await page.locator('.search-button').click();
  await expect(page).toHaveURL(/search=socks/);

  // Add 2 of the product to the cart.
  const product = page.getByTestId('product-container').filter({ hasText: PRODUCT });
  await expect(product).toBeVisible();
  await product.getByLabel('Quantity').selectOption('2');
  await product.getByTestId('add-to-cart-button').click();
  await expect(page.locator('.cart-quantity')).toHaveText('2');

  // Checkout lists the item; changing the delivery option changes the shipping cost.
  await page.locator('.cart-link').click();
  await expect(page).toHaveURL(/\/checkout/);
  await expect(page.getByText(PRODUCT)).toBeVisible();
  const shipping = page
    .locator('.payment-summary-row')
    .filter({ hasText: 'Shipping & handling' })
    .locator('.payment-summary-money');
  await expect(shipping).toHaveText('$0.00');
  await page.locator('.delivery-option').last().click();
  await expect(shipping).not.toHaveText('$0.00');

  // Place the order: it appears on the Orders page with the right quantity.
  await page.getByRole('button', { name: 'Place your order' }).click();
  await expect(page).toHaveURL(/\/orders/);
  const order = page.locator('.order-container').first();
  await expect(order.getByText(PRODUCT)).toBeVisible();
  await expect(order.getByText('Quantity: 2')).toBeVisible();
  await expect(page.locator('.cart-quantity')).toHaveText('0');

  // Tracking shows the item, its quantity and the progress steps.
  await order.getByRole('button', { name: 'Track package' }).click();
  await expect(page).toHaveURL(/\/tracking\//);
  const tracking = page.locator('.order-tracking');
  await expect(tracking.getByText(PRODUCT)).toBeVisible();
  await expect(tracking.getByText('Quantity: 2')).toBeVisible();
  await expect(tracking.getByText('Preparing')).toBeVisible();
});
