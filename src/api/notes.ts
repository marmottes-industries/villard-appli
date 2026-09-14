import { apiClient } from './client';
import type { ImageRef } from './images';

export interface Note {
  '@id': string;
  '@type': 'Note';
  id: number;
  title: string;
  content: string;
  createdAt: string;
  author: string; // IRI '/api/users/{id}'
  property: string; // IRI '/api/properties/{id}'
  images: ImageRef[]; // lecture seule, cf. API.md §4.12
}

export interface NoteCreatePayload {
  title: string;
  content: string;
  property: string;
}

export type NoteUpdatePayload = Partial<Omit<NoteCreatePayload, 'property'>>;

export const notesApi = {
  list: (property?: string | null) =>
    apiClient.get<Note[]>('/api/notes', { params: property ? { property } : undefined }),
  get: (id: number) => apiClient.get<Note>(`/api/notes/${id}`),
  create: (payload: NoteCreatePayload) =>
    apiClient.post<Note>('/api/notes', payload),
  update: (id: number, payload: NoteUpdatePayload) =>
    apiClient.patch<Note>(`/api/notes/${id}`, payload, {
      headers: { 'Content-Type': 'application/merge-patch+json' },
    }),
  remove: (id: number) => apiClient.delete<void>(`/api/notes/${id}`),
};

export function idFromIri(iri: string): number | null {
  const match = iri.match(/\/api\/notes\/(\d+)/);
  return match ? Number(match[1]) : null;
}
