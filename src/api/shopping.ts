import { apiClient } from './client';

export interface ShoppingItem {
  '@id': string;
  '@type': 'ShoppingItem';
  id: number;
  name: string;
  quantity: number;
  purchased: boolean;
  category: string;
  property: string; // IRI '/api/properties/{id}'
}

export interface ShoppingCreatePayload {
  name: string;
  quantity: number;
  purchased?: boolean;
  category: string;
  property: string;
}

export type ShoppingUpdatePayload = Partial<Omit<ShoppingCreatePayload, 'property'>>;

export const shoppingApi = {
  list: (property?: string | null) =>
    apiClient.get<ShoppingItem[]>('/api/shopping_items', { params: property ? { property } : undefined }),
  create: (payload: ShoppingCreatePayload) =>
    apiClient.post<ShoppingItem>('/api/shopping_items', payload),
  update: (id: number, payload: ShoppingUpdatePayload) =>
    apiClient.patch<ShoppingItem>(`/api/shopping_items/${id}`, payload, {
      headers: { 'Content-Type': 'application/merge-patch+json' },
    }),
  remove: (id: number) => apiClient.delete<void>(`/api/shopping_items/${id}`),
};

export function idFromIri(iri: string): number | null {
  const match = iri.match(/\/api\/shopping_items\/(\d+)/);
  return match ? Number(match[1]) : null;
}
