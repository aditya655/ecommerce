import type { Product } from 'shared';

// True when every word the user typed appears somewhere in the product name
// (or one of its keywords, if the product has any).
export function matchesSearch(product: Product, term: string): boolean {
  const searchable = [product.name, ...(product.keywords ?? [])].join(' ').toLowerCase();

  return term
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => searchable.includes(word));
}
