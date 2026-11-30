import axios from "axios";
import dayjs from "dayjs";
import { useState, useEffect } from "react";
import { useParams, Link } from "react-router";
import { Header } from "../../components/Header";
import "./tracking.css";

export function TrackingPage({ cart }) {
  // The URL looks like /tracking/:orderId/:productId
  const { orderId, productId } = useParams();
  const [order, setOrder] = useState(null);

  // Re-fetch whenever the URL points to a different order.
  useEffect(() => {
    const fetchTrackingData = async () => {
    let response = await axios.get(`/api/orders/${orderId}?expand=products`);
    setOrder(response.data);
    };

    fetchTrackingData();
  }, [orderId]);

  // Show nothing in the page body until the order has loaded.
  if (!order) {
    return (
      <>
        <title>Tracking</title>
        <Header cart={cart} />
      </>
    );
  }

  const orderProduct = order.products.find((orderProduct) => {
    return orderProduct.productId === productId;
  });

  // How far along the delivery is, from order placed (0%) to arrival (100%).
  const totalDeliveryTimeMs =
    orderProduct.estimatedDeliveryTimeMs - order.orderTimeMs;
  const timePassedMs = dayjs().valueOf() - order.orderTimeMs;
  const deliveryPercent = Math.min(
    (timePassedMs / totalDeliveryTimeMs) * 100,
    100,
  );

  const isPreparing = deliveryPercent < 33;
  const isShipped = deliveryPercent >= 33 && deliveryPercent < 100;
  const isDelivered = deliveryPercent === 100;

  return (
    <>
      <title>Tracking</title>

      <Header cart={cart} />

      <div className="tracking-page">
        <div className="order-tracking">
          <Link className="back-to-orders-link link-primary" to="/orders">
            View all orders
          </Link>

          <div className="delivery-date">
            {isDelivered ? "Delivered on" : "Arriving on"}{" "}
            {dayjs(orderProduct.estimatedDeliveryTimeMs).format("dddd, MMMM D")}
          </div>

          <div className="product-info">{orderProduct.product.name}</div>

          <div className="product-info">Quantity: {orderProduct.quantity}</div>

          <img
            className="product-image"
            src={`/${orderProduct.product.image}`}
          />

          <div className="progress-labels-container">
            <div
              className={`progress-label ${isPreparing ? "current-status" : ""}`}
            >
              Preparing
            </div>
            <div
              className={`progress-label ${isShipped ? "current-status" : ""}`}
            >
              Shipped
            </div>
            <div
              className={`progress-label ${isDelivered ? "current-status" : ""}`}
            >
              Delivered
            </div>
          </div>

          <div className="progress-bar-container">
            <div
              className="progress-bar"
              style={{ width: `${deliveryPercent}%` }}
            ></div>
          </div>
        </div>
      </div>
    </>
  );
}
