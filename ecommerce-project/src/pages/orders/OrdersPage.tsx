// TODO (you): convert this file to OrdersPage.tsx (practice rep 3 of 3; 06-typescript-migration.md).
// Reverted on purpose so you can practise. Use HomePage.tsx and CheckoutPage.tsx as examples.
// What to work out yourself:
//   1. Rename the file with `git mv`.
//   2. A props type for { cart, loadCart }.
//   3. The type for the orders state (what does useState([]) infer, and why is that a problem?).
//   4. Replace the axios call with getJson and the right schema from 'shared' (the URL asks for ?expand=products).
//   5. Run `npm run typecheck`, `npm test` and `npm run test:e2e`; all three must pass. Then delete this comment.

import {getJson} from '../../util/api';
import { useState, useEffect } from 'react';
import { Header } from '../../components/Header';
import { OrdersGrid } from './OrdersGrid';
import './OrdersPage.css';


import {orderWithProductsListSchema, type CartItem, type OrderWithProducts} from 'shared';
import type {LoadCart} from '../../types';

type OrdersPageProps = {
  cart:CartItem[];
  loadCart:LoadCart;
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
