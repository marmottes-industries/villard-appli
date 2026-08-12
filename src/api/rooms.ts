import { apiClient } from './client';

// Cf. API.md §4.11. Pas de valeur « autre » : une pièce atypique reste `null`.
export type RoomType =
  | 'kitchen'
  | 'bathroom'
  | 'toilet'
  | 'bedroom'
  | 'living_room'
  | 'office'
  | 'laundry'
  | 'hallway'
  | 'garage'
  | 'cellar'
  | 'attic'
  | 'outdoor';

export interface Room {
  '@id': string;
  '@type': 'Room';
  id: number;
  name: string;
  type: RoomType | null;
  position: number;
  archived: boolean;
  property: string; // IRI '/api/properties/{id}'
}

/**
 * Lecture seule côté mobile : la création et le renommage des pièces sont
 * réservés au gestionnaire, et l'app n'a aucun écran d'administration des
 * logements (ni membres, ni CRUD logement). Cela se fait sur le web.
 */
export const roomsApi = {
  list: (property?: string | null) =>
    apiClient.get<Room[]>('/api/rooms', { params: property ? { property } : undefined }),
};

export function idFromIri(iri: string): number | null {
  const match = iri.match(/\/api\/rooms\/(\d+)/);
  return match ? Number(match[1]) : null;
}
