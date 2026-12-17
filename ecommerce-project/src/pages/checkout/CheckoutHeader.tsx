import type { CartItem } from 'shared';
import './checkout-header.css';

type CheckoutHeaderProps = {
  cart: CartItem[];
};

export function CheckoutHeader({ cart }: CheckoutHeaderProps) {
  let totalQuantity = 0;
  cart.forEach((cartItem) => {
    totalQuantity += cartItem.quantity;
  });

  return (
    <div className="checkout-header">
      <div className="header-content">
        <div className="checkout-header-left-section">
          <a href="/">
            <img className="logo" src="/brand/logo.png" />
            <img className="mobile-logo" src="/brand/mobile-logo.png" />
          </a>
        </div>

        <div className="checkout-header-middle-section">
          Checkout (
          <a className="return-to-home-link" href="/">
            {totalQuantity} items
          </a>
          )
        </div>

        <div className="checkout-header-right-section">
          <img src="/images/icons/checkout-lock-icon.png" />
        </div>
      </div>
    </div>
  );
}
