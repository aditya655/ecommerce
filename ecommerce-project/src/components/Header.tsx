import { useEffect, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { productListSchema, type CartItem, type Product } from 'shared';
import { getJson } from '../util/api';
import { matchesSearch } from '../util/search';
import './Header.css';

type HeaderProps = {
  cart: CartItem[];
};

const MAX_SUGGESTIONS = 8;

export function Header({cart}: HeaderProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get('search') ?? '';

  const [products, setProducts] = useState<Product[]>([]);
  const [searchText, setSearchText] = useState(urlSearch);
  const [showSuggestions, setShowSuggestions] = useState(false);
  // -1 = nothing highlighted with the arrow keys.
  const [activeIndex, setActiveIndex] = useState(-1);

  // The header is on every page, so it loads the products itself
  // to have something to suggest.
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setProducts(await getJson('/api/products', productListSchema));
      } catch (error) {
        console.error('Failed to load products for search:', error);
      }
    };
    loadProducts();
  }, []);

  // Keep the box in sync when the URL changes (e.g. back button).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setSearchText(urlSearch), [urlSearch]);

  let totalQuantity = 0;

  cart.forEach((cartItem) => {
    totalQuantity += cartItem.quantity;
  });

  const suggestions = searchText.trim()
    ? products.filter((product) => matchesSearch(product, searchText)).slice(0, MAX_SUGGESTIONS)
    : [];
  const suggestionsVisible = showSuggestions && suggestions.length > 0;

  const runSearch = (term = searchText) => {
    term = term.trim();
    setShowSuggestions(false);
    setActiveIndex(-1);
    navigate(term ? `/?search=${encodeURIComponent(term)}` : '/');
  };

  const updateSearchText = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchText(event.target.value);
    setShowSuggestions(true);
    setActiveIndex(-1);
  };

  const moveHighlight = (step: number) => {
    const newIndex = (activeIndex + step + suggestions.length) % suggestions.length;
    setActiveIndex(newIndex);
    setSearchText(suggestions[newIndex].name);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      runSearch();
    } else if (event.key === 'ArrowDown' && suggestionsVisible) {
      event.preventDefault();
      moveHighlight(1);
    } else if (event.key === 'ArrowUp' && suggestionsVisible) {
      event.preventDefault();
      moveHighlight(-1);
    } else if (event.key === 'Escape') {
      setShowSuggestions(false);
      setActiveIndex(-1);
    }
  };

  return (
      <div className="header">
        <div className="left-section">
          <Link to ="/" className="header-link">
            <img className="logo"
              src="/brand/logo-white.png" />
            <img className="mobile-logo"
              src="/brand/mobile-logo-white.png" />
          </Link>
        </div>

        <div className="middle-section">
          <input
            className="search-bar"
            type="text"
            placeholder="Search"
            aria-label="Search products"
            autoComplete="off"
            value={searchText}
            onChange={updateSearchText}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setShowSuggestions(false)}
          />

          <button className="search-button" onClick={() => runSearch()}>
            <img className="search-icon" src="/images/icons/search-icon.png" />
          </button>

          {suggestionsVisible && (
            <ul className="search-suggestions">
              {suggestions.map((product, index) => (
                <li
                  key={product.id}
                  className={index === activeIndex ? 'active' : ''}
                  // mousedown fires before the input's blur, so the click isn't lost.
                  onMouseDown={(event) => {
                    event.preventDefault();
                    setSearchText(product.name);
                    runSearch(product.name);
                  }}
                >
                  {product.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="right-section">
          <Link className ="orders-link header-link" to ="/orders">

            <span className="orders-text">Orders</span>
          </Link>

          <Link className ="cart-link header-link" to="/checkout">
            <img className="cart-icon" src="/images/icons/cart-icon.png" />
            <div className="cart-quantity">{totalQuantity}</div>
            <div className="cart-text">Cart</div>
          </Link>
        </div>
      </div>
  );
}
