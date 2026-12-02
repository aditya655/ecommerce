import axios from 'axios';
import dayjs from 'dayjs';
import { useState } from 'react';
import { formatMoney } from '../../util/money';
import { DeliveryOptions } from './DeliveryOptions';

// Each cart item gets its own component so it can keep track of
// whether it is being edited and the quantity typed into its input box.
export function CartItem({ cartItem, deliveryOptions, loadCart }) {
  const [isEditing, setIsEditing] = useState(false);
  const [newQuantity, setNewQuantity] = useState(cartItem.quantity);

  const selectedDeliveryOption = deliveryOptions.find((deliveryOption) => {
    return deliveryOption.id === cartItem.deliveryOptionId;
  });

  const startEditing = () => {
    setNewQuantity(cartItem.quantity);
    setIsEditing(true);
  };

  const saveQuantity = async () => {
    if (!Number.isInteger(newQuantity) || newQuantity < 1 || newQuantity > 999) {
      alert('Quantity must be between 1 and 999.');
      return;
    }
    await axios.put(`/api/cart-items/${cartItem.productId}`, {
      quantity: newQuantity,
    });
    await loadCart();
    setIsEditing(false);
  };

  const deleteCartItem = async () => {
    await axios.delete(`/api/cart-items/${cartItem.productId}`);
    await loadCart();
  };

  return (
    <div className="cart-item-container">
      <div className="delivery-date">
        Delivery date:{" "}
        {dayjs(selectedDeliveryOption.estimatedDeliveryTimeMs).format(
          "dddd, MMMM D",
        )}
      </div>

      <div className="cart-item-details-grid">
        <img className="product-image" src={cartItem.product.image} />

        <div className="cart-item-details">
          <div className="product-name">{cartItem.product.name}</div>
          <div className="product-price">
            {formatMoney(cartItem.product.priceCents)}
          </div>
          <div className="product-quantity">
            <span>
              Quantity:{" "}
              {isEditing ? (
                <input
                  type="number"
                  min="1"
                  max="999"
                  className="quantity-input"
                  value={newQuantity}
                  onChange={(event) =>
                    setNewQuantity(Number(event.target.value))
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") saveQuantity();
                    if (event.key === "Escape") setIsEditing(false);
                  }}
                />
              ) : (
                <span className="quantity-label">{cartItem.quantity}</span>
              )}
            </span>
            {isEditing ? (
              <span
                className="save-quantity-link link-primary"
                onClick={saveQuantity}
              >
                Save
              </span>
            ) : (
              <span
                className="update-quantity-link link-primary"
                onClick={startEditing}
              >
                Update
              </span>
            )}
            <span
              className="delete-quantity-link link-primary"
              onClick={deleteCartItem}
            >
              Delete
            </span>
          </div>
        </div>

        <DeliveryOptions
          cartItem={cartItem}
          deliveryOptions={deliveryOptions}
          loadCart={loadCart}
        />
      </div>
    </div>
  );
}
