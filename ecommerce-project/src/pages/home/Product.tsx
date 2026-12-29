

import axios from 'axios';
import { useState, type ChangeEvent, type ReactElement } from 'react';
import { MAX_QUANTITY, type AddToCartBody, type Product as ProductData } from 'shared';
import type { LoadCart } from '../../types';
import { formatMoney } from '../../util/money';



// Builds the dropdown options 1-10, plus a "10+" option that
// switches to a number box for 11-999.
function getQuantityOptions():ReactElement[] {
  const options = [];

  for (let i = 1; i <= 10; i++) {
    options.push(<option key={i} value={i}>{i}</option>);
  }
  options.push(<option key="10+" value="10+">10+</option>);

  return options;
}

const quantityOptions = getQuantityOptions();

function isValidCustomQuantity(value:number):boolean {
  return Number.isInteger(value) && value >= 11 && value <= MAX_QUANTITY;
}

type ProductProps = {
  product:ProductData;
  loadCart:LoadCart;
};

// Each product gets its own component so it can keep track of
// its own selected quantity with useState.
export function Product({ product,loadCart }: ProductProps):ReactElement {
  const [quantity, setQuantity] = useState(1);
  // true = showing the number box instead of the dropdown.
  const [isCustomQuantity, setIsCustomQuantity] = useState(false);
  const [customQuantity, setCustomQuantity] = useState(11);

  const selectQuantity = (event:ChangeEvent<HTMLSelectElement>) => {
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
      const body: AddToCartBody = {
        productId: product.id,
        quantity: quantityToAdd,

      };
      await axios.post('/api/cart-items', body);
      await loadCart();
    } catch (error) {
      // e.g. the cart would go over 999 of this product.
      let message = 'Could not add to cart.';
      if(axios.isAxiosError(error)){
         message = error.response?.data?.error ?? message;
      }
      alert(message);
       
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
