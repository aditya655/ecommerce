import type { CartItemWithProduct, DeliveryOptionWithDate } from 'shared';
import type { LoadCart } from '../../types';
import { CartItem } from './CartItem';

type OrderSummaryProps = {
  cart: CartItemWithProduct[];
  deliveryOptions: DeliveryOptionWithDate[];
  loadCart: LoadCart;
};

export function OrderSummary({ cart, deliveryOptions, loadCart }: OrderSummaryProps) {
  return (
    <div className="order-summary">
      {deliveryOptions.length > 0 &&
        cart.map((cartItem) => {
          return (
            <CartItem
              key={cartItem.productId}
              cartItem={cartItem}
              deliveryOptions={deliveryOptions}
              loadCart={loadCart}
            />
          );
        })}
    </div>
  );
}
