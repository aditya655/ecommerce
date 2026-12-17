// TODO (you): convert this file to Product.tsx (practice rep 1 of 3; 06-typescript-migration.md, Frontend checklist).
// Product, CartItem and OrdersPage are left in JavaScript for practice; once all 3 are done, `allowJs` can come out of tsconfig.app.json.
// Every other component is already converted, so use them as examples (ProductsGrid.tsx, CartItem.tsx).
// What to work out yourself:
//   1. Rename the file with `git mv` so git keeps its history.
//   2. A props type for { product, loadCart }. Where do the Product and LoadCart types live?
//   3. The event types for selectQuantity and the number box's onChange. Which HTML element fires each one?
//   4. Parameter and return types for getQuantityOptions and isValidCustomQuantity.
//   5. Replace MAX_QUANTITY with the one 'shared' exports, and type the POST body with the shared request type.
//   6. Run `npm run typecheck`, `npm test` and `npm run test:e2e`; all three must pass. Then delete this comment.

import axios from 'axios';
import { useState } from 'react';
import { formatMoney } from '../../util/money';

const MAX_QUANTITY = 999;

// Builds the dropdown options 1-10, plus a "10+" option that
// switches to a number box for 11-999.
function getQuantityOptions() {
  const options = [];

  for (let i = 1; i <= 10; i++) {
    options.push(<option key={i} value={i}>{i}</option>);
  }
  options.push(<option key="10+" value="10+">10+</option>);

  return options;
}

const quantityOptions = getQuantityOptions();

function isValidCustomQuantity(value) {
  return Number.isInteger(value) && value >= 11 && value <= MAX_QUANTITY;
}

// Each product gets its own component so it can keep track of
// its own selected quantity with useState.
export function Product({ product, loadCart }) {
  const [quantity, setQuantity] = useState(1);
  // true = showing the number box instead of the dropdown.
  const [isCustomQuantity, setIsCustomQuantity] = useState(false);
  const [customQuantity, setCustomQuantity] = useState(11);

  const selectQuantity = (event) => {
    if (event.target.value === '10+') {
      setCustomQuantity(11);
      setIsCustomQuantity(true);
    } else {
      setQuantity(Number(event.target.value));
    }
  };

  // Leaving the number box with an invalid value goes back to the dropdown at 1.
  const checkCustomQuantity = () => {
    if (!isValidCustomQuantity(customQuantity)) {
      setIsCustomQuantity(false);
      setQuantity(1);
    }
  };

  const addToCart = async () => {
    const quantityToAdd = isCustomQuantity ? customQuantity : quantity;

    if (!Number.isInteger(quantityToAdd) || quantityToAdd < 1 || quantityToAdd > MAX_QUANTITY) {
      alert(`Please enter a quantity between 1 and ${MAX_QUANTITY}.`);
      return;
    }

    try {
      await axios.post('/api/cart-items', {
        productId: product.id,
        quantity: quantityToAdd,
      });
      await loadCart();
    } catch (error) {
      // e.g. the cart would go over 999 of this product.
      alert(error.response?.data?.error ?? 'Could not add to cart.');
    }
  };

  return (
    <div className="product-container" data-testid="product-container">
      <div className="product-image-container">
        <img className="product-image" data-testid="product-image"
          src={product.image} />
      </div>

      <div className="product-name limit-text-to-2-lines">
        {product.name}
      </div>

      <div className="product-rating-container">
        <img className="product-rating-stars"
          data-testid="product-rating-stars-image"
          src={`/images/ratings/rating-${product.rating.stars * 10}.png`} />
        <div className="product-rating-count link-primary">
          {product.rating.count}
        </div>
      </div>

      <div className="product-price">
        {formatMoney(product.priceCents)}
      </div>

      <div className="product-quantity-container">
        {isCustomQuantity ? (
          <input
            type="number"
            className="quantity-input"
            min="11"
            max={MAX_QUANTITY}
            value={customQuantity}
            onChange={(event) => setCustomQuantity(Number(event.target.value))}
            onBlur={checkCustomQuantity}
            aria-label="Quantity"
            autoFocus
          />
        ) : (
          <select value={quantity} onChange={selectQuantity} aria-label="Quantity">
            {quantityOptions}
          </select>
        )}
      </div>

      <div className="product-spacer"></div>

      <div className="added-to-cart">
        <img src="/images/icons/checkmark.png" />
        Added
      </div>

      <button className="add-to-cart-button
       button-primary" data-testid="add-to-cart-button" onClick={addToCart}>
        Add to Cart
      </button>
    </div>
  );
}
