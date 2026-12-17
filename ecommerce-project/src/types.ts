// Frontend-only types. Data shapes (Product, CartItem, Order…) come from 'shared' instead.

// Reloads the cart from the server; passed down to every component that changes the cart.
export type LoadCart = () => Promise<void>;
