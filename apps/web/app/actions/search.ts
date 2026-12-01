'use server';

import { shopApi } from '@/lib/vendure';
import { demoSearch, isDemoStorefront } from '@/lib/demo-catalog';
import { getProductRouteIndex } from '@/lib/product-routes.server';

export interface SearchHit {
    name: string;
    slug: string;
    href: string;
    /** Минимальная цена товара, копейки. */
    price: number;
}

const SEARCH_QUERY = /* GraphQL */ `
    query SearchProducts($filters: [ProductFilterParameter!]!) {
        products(options: { filter: { _and: $filters }, take: 8 }) {
            items {
                name
                slug
                variants { priceWithTax }
            }
        }
    }
`;

export async function searchProducts(term: string): Promise<SearchHit[]> {
    term = term.trim().slice(0, 120);
    if (term.length < 2) return [];
    let hits: Array<Omit<SearchHit, 'href'>>;

    if (isDemoStorefront) {
        hits = demoSearch(term);
    } else {
            const data = await shopApi<{
                products: {
                    items: Array<{
                        name: string;
                        slug: string;
                        variants: { priceWithTax: number }[];
                    }>;
                };
            }>(SEARCH_QUERY, { filters: term.split(/\s+/u).map(word => ({ name: { contains: word } })) }, { revalidate: 30 });

            hits = data.products.items.filter(item => item.variants.length).map(item => ({
                name: item.name,
                slug: item.slug,
                price: Math.min(...item.variants.map(v => v.priceWithTax)),
            }));
    }

    if (hits.length === 0) return [];

    const routes = await getProductRouteIndex();
    return hits.map(hit => ({
        ...hit,
        href: routes.get(hit.slug)?.href ?? `/product/${hit.slug}`,
    }));
}
