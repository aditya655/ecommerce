import { useState, useEffect } from 'react';
import { orderWithProductsListSchema, type CartItem, type OrderWithProducts } from 'shared';
import { Header } from '../../components/Header';
import type { LoadCart } from '../../types';
import { getJson } from '../../util/api';
import { OrdersGrid } from './OrdersGrid';
import './OrdersPage.css';

type OrdersPageProps = {
  cart: CartItem[];
  loadCart: LoadCart;
};

export function OrdersPage({ cart, loadCart }: OrdersPageProps) {
  const [orders, setOrders] = useState<OrderWithProducts[]>([]);

  useEffect(() => {
    const fetchOrdersData = async () => {
      setOrders(await getJson('/api/orders?expand=products', orderWithProductsListSchema));
    };

    fetchOrdersData();
  }, []);

  return (
    <>
      <title>Orders</title>

      <Header cart={cart} />

      <div className="orders-page">
        <div className="page-title">Your Orders</div>

        <OrdersGrid orders={orders} loadCart={loadCart} />
      </div>
    </>
  );
}
