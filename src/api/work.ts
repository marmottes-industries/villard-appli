import { apiClient } from './client';
import type { ImageRef } from './images';

export type WorkStatus = 'suggested' | 'planned' | 'in_progress' | 'done' | 'cancelled';
export type WorkType = 'diy' | 'pro';
export type WorkPriority = 'low' | 'medium' | 'high';

export interface Work {
  '@id': string;
  '@type': 'Work';
  id: number;
  title: string;
  description: string | null;
  status: WorkStatus;
  type: WorkType | null;
  priority: WorkPriority | null;
  author: string;
  room: string | null; // IRI '/api/rooms/{id}' — null si non localisés
  property: string; // IRI '/api/properties/{id}'
  createdAt: string;
  scheduledFor: string | null;
  completedAt: string | null;
  estimatedCost: number | null;
  actualCost: number | null;
  images: ImageRef[]; // lecture seule, cf. API.md §4.12
}

export interface WorkCreatePayload {
  title: string;
  description?: string | null;
  status?: WorkStatus;
  type?: WorkType | null;
  priority?: WorkPriority | null;
  scheduledFor?: string | null;
  estimatedCost?: number | null;
  actualCost?: number | null;
  room?: string | null;
  property: string;
}

export type WorkUpdatePayload = Partial<Omit<WorkCreatePayload, 'property'>>;

export const worksApi = {
  list: (property?: string | null) =>
    apiClient.get<Work[]>('/api/works', { params: property ? { property } : undefined }),
  get: (id: number) => apiClient.get<Work>(`/api/works/${id}`),
  create: (payload: WorkCreatePayload) =>
    apiClient.post<Work>('/api/works', payload),
  update: (id: number, payload: WorkUpdatePayload) =>
    apiClient.patch<Work>(`/api/works/${id}`, payload, {
      headers: { 'Content-Type': 'application/merge-patch+json' },
    }),
  remove: (id: number) => apiClient.delete<void>(`/api/works/${id}`),
};

export function idFromIri(iri: string): number | null {
  const match = iri.match(/\/api\/works\/(\d+)/);
  return match ? Number(match[1]) : null;
}
