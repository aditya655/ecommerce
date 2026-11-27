import {Routes, Route} from 'react-router';
import { HomePage } from './pages/HomePage';
import './App.css'

function App() {


  return (
    <Routes>
      <Route path="/" element={<HomePage />}>  </Route>
      <Route path="checkout" element={<CheckOut />}>  </Route>
      <Route path="orders" element={<Orders />}>  </Route>
      <Route path="tracking" element={<Tracking />}>  </Route>
    </Routes>
    
  );
}

export default App
