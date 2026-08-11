import { apiClient } from './client';

export type PropertyRole = 'manager' | 'occupant';

/**
 * Palette fermée côté API (cf. `API.md` §4.9). L'hexadécimal correspondant est
 * renvoyé par le serveur dans `accentHex` : le client n'embarque pas la table.
 */
export type AccentColor = 'forest' | 'lake' | 'wood' | 'slate' | 'plum' | 'lichen';

/**
 * Forme embarquée dans `/api/me` (groupe `property:summary`) : suffisante pour
 * amorcer le sélecteur de logement sans second appel.
 */
export interface PropertySummary {
  '@id': string;
  '@type'?: 'Property';
  id: number;
  name: string;
  slug: string;
  city: string;
  latitude: number;
  longitude: number;
  timezone: string;
  accentColor: AccentColor;
  /** Dérivé de `accentColor` côté serveur, en lecture seule. */
  accentHex: string;
  archived: boolean;
}

/** Forme complète renvoyée par `/api/properties` (groupe `property:read`). */
export interface Property extends PropertySummary {
  address?: string | null;
  secondaryLocationName?: string | null;
  secondaryLatitude?: number | null;
  secondaryLongitude?: number | null;
}

/** Appartenance de l'utilisateur courant à un logement, telle que `/api/me` la renvoie. */
export interface PropertyMembership {
  '@id': string;
  '@type'?: 'PropertyMember';
  role: PropertyRole;
  property: PropertySummary;
}

export const propertiesApi = {
  list: () => apiClient.get<Property[]>('/api/properties'),
};

export function idFromIri(iri: string): number | null {
  const match = iri.match(/\/api\/properties\/(\d+)/);
  return match ? Number(match[1]) : null;
}
