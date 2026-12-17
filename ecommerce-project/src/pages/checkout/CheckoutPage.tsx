import { useState, useEffect } from 'react';
import {
  deliveryOptionWithDateListSchema,
  paymentSummarySchema,
  type CartItemWithProduct,
  type DeliveryOptionWithDate,
  type PaymentSummary as PaymentSummaryData,
} from 'shared';
import type { LoadCart } from '../../types';
import { getJson } from '../../util/api';
import { CheckoutHeader } from './CheckoutHeader';
import { OrderSummary } from './OrderSummary';
import { PaymentSummary } from './PaymentSummary';
import "./CheckoutPage.css";

type CheckoutPageProps = {
  cart: CartItemWithProduct[];
  loadCart: LoadCart;
};

export function CheckoutPage({ cart, loadCart }: CheckoutPageProps) {
  const [deliveryOptions, setDeliveryOptions] = useState<DeliveryOptionWithDate[]>([]);
  const [paymentSummary, setPaymentSummary] = useState<PaymentSummaryData | null>(null);

  // Re-fetch whenever the cart changes, so the payment summary (shipping
  // cost, totals) updates when you change a quantity or delivery option.
  useEffect(() => {
    const fetchCheckoutData = async () => {
      setDeliveryOptions(
        await getJson('/api/delivery-options?expand=estimatedDeliveryTime', deliveryOptionWithDateListSchema),
      );
      setPaymentSummary(await getJson('/api/payment-summary', paymentSummarySchema));
    };

    fetchCheckoutData();
  }, [cart]);

  return (
    <>
      <title>Checkout</title>

      <CheckoutHeader cart={cart} />

      <div className="checkout-page">
        <div className="page-title">Review your order</div>

        <div className="checkout-grid">
          <OrderSummary
            cart={cart}
            deliveryOptions={deliveryOptions}
            loadCart={loadCart}
          />

          <PaymentSummary paymentSummary={paymentSummary} loadCart={loadCart} />
        </div>
      </div>
    </>
  );
}
