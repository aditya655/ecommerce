import axios from 'axios';
import {Routes, Route} from 'react-router';
import {useState, useEffect } from 'react';
import { HomePage } from './pages/home/HomePage';
import { CheckoutPage } from './pages/checkout/CheckoutPage';
import { OrdersPage } from './pages/orders/OrdersPage';
import { TrackingPage } from './pages/tracking/TrackingPage';

import './App.css'

function App() {
   const [cart,setCart] = useState([]);

  const loadCart = async () => {
    const response = await axios.get('/api/cart-items?expand=product');
    setCart(response.data);
  };

  useEffect(() => {
    const fetchAppData = async () => {
      const response = await axios.get('/api/cart-items?expand=product');
      setCart(response.data);
    };

    fetchAppData();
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
