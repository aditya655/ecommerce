import type { Product as ProductData } from 'shared';
import type { LoadCart } from '../../types';
import { Product } from './Product';

type ProductsGridProps = {
  products: ProductData[];
  loadCart: LoadCart;
};

export function ProductsGrid({ products, loadCart }: ProductsGridProps) {
  return (
    <div className="products-grid">
      {products.map((product) => {
        return <Product key={product.id} product={product} loadCart={loadCart} />;
      })}
    </div>
  );
}
