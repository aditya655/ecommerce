import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { productListSchema, type CartItem, type Product } from 'shared';
import { Header } from '../../components/Header';
import type { LoadCart } from '../../types';
import { getJson } from '../../util/api';
import { matchesSearch } from '../../util/search';
import { ProductsGrid } from './ProductsGrid';
import './HomePage.css';

type HomePageProps = {
  cart: CartItem[];
  loadCart: LoadCart;
};

export function HomePage({ cart, loadCart }: HomePageProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchParams] = useSearchParams();
  const search = (searchParams.get('search') ?? '').trim();

  useEffect(() => {
    const getHomeData = async () => {
      setProducts(await getJson('/api/products', productListSchema));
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
