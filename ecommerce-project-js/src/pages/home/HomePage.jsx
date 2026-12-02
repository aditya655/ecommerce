import axios from 'axios';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Header } from '../../components/Header';
import { ProductsGrid } from './ProductsGrid';
import { matchesSearch } from '../../util/search';
import './HomePage.css';

export function HomePage({ cart, loadCart }) {
  const [products, setProducts] = useState([]);
  const [searchParams] = useSearchParams();
  const search = (searchParams.get('search') ?? '').trim();

  useEffect(() => {
    const getHomeData = async () => {
      const response = await axios.get("/api/products");
      setProducts(response.data);
    };
    getHomeData();
  }, []);

  const shownProducts = search
    ? products.filter((product) => matchesSearch(product, search))
    : products;

  return (
    <>
      <title>Ecommerce Project</title>

      <Header cart={cart} />

      <div className="home-page">
        {search && products.length > 0 && shownProducts.length === 0 ? (
          <p className="no-results">No products matched "{search}".</p>
        ) : (
          <ProductsGrid products={shownProducts} loadCart={loadCart} />
        )}
      </div>
    </>
  );
}
