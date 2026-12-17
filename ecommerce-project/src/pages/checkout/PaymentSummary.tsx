import axios from 'axios';
import { useNavigate } from 'react-router';
import type { PaymentSummary as PaymentSummaryData } from 'shared';
import type { LoadCart } from '../../types';
import { formatMoney } from '../../util/money';

type PaymentSummaryProps = {
  // null until the page has loaded it.
  paymentSummary: PaymentSummaryData | null;
  loadCart: LoadCart;
};

export function PaymentSummary({ paymentSummary, loadCart }: PaymentSummaryProps) {
  const navigate = useNavigate();

  // Turns the cart into an order. The backend empties the cart,
  // so reload it, then go to the Orders page to see the new order.
  const placeOrder = async () => {
    await axios.post("/api/orders");
    await loadCart();
    navigate("/orders");
  };

  return (
    <div className="payment-summary">
      <div className="payment-summary-title">Payment Summary</div>

      {paymentSummary && (
        <>
          <div className="payment-summary-row">
            <div>Items ({paymentSummary.totalItems}):</div>
            <div className="payment-summary-money">
              {formatMoney(paymentSummary.productCostCents)}
            </div>
          </div>

          <div className="payment-summary-row">
            <div>Shipping &amp; handling:</div>
            <div className="payment-summary-money">
              {formatMoney(paymentSummary.shippingCostCents)}
            </div>
          </div>

          <div className="payment-summary-row subtotal-row">
            <div>Total before tax:</div>
            <div className="payment-summary-money">
              {formatMoney(paymentSummary.totalCostBeforeTaxCents)}
            </div>
          </div>

          <div className="payment-summary-row">
            <div>Estimated tax (10%):</div>
            <div className="payment-summary-money">
              {formatMoney(paymentSummary.taxCents)}
            </div>
          </div>

          <div className="payment-summary-row total-row">
            <div>Order total:</div>
            <div className="payment-summary-money">
              {formatMoney(paymentSummary.totalCostCents)}
            </div>
          </div>

          <button
            className="place-order-button button-primary"
            onClick={placeOrder}
            disabled={paymentSummary.totalItems === 0}
          >
            Place your order
          </button>
        </>
      )}
    </div>
  );
}
