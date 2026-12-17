import {Routes, Route} from 'react-router';
import {useState, useEffect } from 'react';
import { cartItemWithProductListSchema, type CartItemWithProduct } from 'shared';
import { getJson } from './util/api';
import { HomePage } from './pages/home/HomePage';
import { CheckoutPage } from './pages/checkout/CheckoutPage';
import { OrdersPage } from './pages/orders/OrdersPage';
import { TrackingPage } from './pages/tracking/TrackingPage';

import './App.css'

function App() {
   const [cart,setCart] = useState<CartItemWithProduct[]>([]);

  const loadCart = async () => {
    setCart(await getJson('/api/cart-items?expand=product', cartItemWithProductListSchema));
  };

  useEffect(() => {
    // setCart only runs after the request finishes, so this is safe.
    // The lint rule can't see inside loadCart, so it's disabled here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCart();
  }, []);
  

  return (
    <Routes>
      <Route path="/" element={<HomePage cart = {cart} loadCart = {loadCart}/>}>  </Route>
      <Route path="checkout" element={<CheckoutPage cart = {cart} loadCart = {loadCart}/>}>  </Route>
      <Route path="orders" element={<OrdersPage cart={cart} loadCart={loadCart} />}>  </Route>
      <Route path="tracking/:orderId/:productId" element={<TrackingPage cart={cart} />}>  </Route>
    </Routes>
    
  );
}

export default App
