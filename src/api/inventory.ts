import { apiClient } from './client';

export type InvState = 'ok' | 'worn' | 'replace';

export interface InventoryItem {
  '@id': string;
  '@type': 'InventoryItem';
  id: number;
  name: string;
  quantity: number;
  state: InvState;
  /** Précision de rangement DANS la pièce (« placard du haut »), pas la pièce. */
  location: string | null;
  note: string | null;
  room: string | null; // IRI '/api/rooms/{id}'
  /** @deprecated Remplacé par `room`, retiré à la prochaine majeure de l'API. */
  category: string | null;
  property: string; // IRI '/api/properties/{id}'
}

export interface InventoryCreatePayload {
  name: string;
  quantity: number;
  state: InvState;
  location?: string | null;
  note?: string | null;
  room?: string | null;
  property: string;
}

export type InventoryUpdatePayload = Partial<Omit<InventoryCreatePayload, 'property'>>;

export const inventoryApi = {
  list: (property?: string | null) =>
    apiClient.get<InventoryItem[]>('/api/inventory_items', { params: property ? { property } : undefined }),
  create: (payload: InventoryCreatePayload) =>
    apiClient.post<InventoryItem>('/api/inventory_items', payload),
  update: (id: number, payload: InventoryUpdatePayload) =>
    apiClient.patch<InventoryItem>(`/api/inventory_items/${id}`, payload, {
      headers: { 'Content-Type': 'application/merge-patch+json' },
    }),
  remove: (id: number) => apiClient.delete<void>(`/api/inventory_items/${id}`),
};

export function idFromIri(iri: string): number | null {
  const match = iri.match(/\/api\/inventory_items\/(\d+)/);
  return match ? Number(match[1]) : null;
}
