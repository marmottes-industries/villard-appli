import { Platform } from 'react-native';
import { AxiosError } from 'axios';
import { apiClient } from './client';
import { env } from '@/src/config/env';

/** Image embarquée dans `Note.images` / `Work.images` (cf. API.md §4.12). */
export interface ImageRef {
  '@id': string;
  '@type': 'Image';
  id: number;
  mimeType: string;
  size: number;
  width: number;
  height: number;
  createdAt: string;
  // Chemin signé et temporaire : à préfixer avec l'URL de l'API, jamais à persister.
  url: string;
}

export type ImageParent = { note: string } | { work: string };

/** Photo choisie dans le sélecteur, pas encore envoyée. */
export interface PendingImage {
  uri: string;
  name: string;
  type: string;
  /** Présent uniquement sur la cible web, où FormData attend un vrai `File`. */
  file?: File;
}

/** Modifications d'images faites dans une modale, appliquées à l'enregistrement. */
export interface ImageChanges {
  newImages: PendingImage[];
  removedImageIds: number[];
}

export const MAX_IMAGES = 10;
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
// HEIC volontairement absent : le serveur le refuse, le sélecteur convertit en JPEG.
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const imagesApi = {
  upload: (image: PendingImage, parent: ImageParent) => {
    const form = new FormData();
    if (Platform.OS === 'web' && image.file) {
      form.append('file', image.file);
    } else {
      // Forme propre à React Native : l'objet { uri, name, type } est lu par la couche réseau native.
      form.append('file', { uri: image.uri, name: image.name, type: image.type } as unknown as Blob);
    }
    if ('note' in parent) form.append('note', parent.note);
    else form.append('work', parent.work);

    return apiClient.post<ImageRef>('/api/images', form, {
      // Remplace le `application/json` par défaut du client, et empêche axios de
      // tenter de sérialiser le FormData : la couche réseau pose la boundary.
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (data) => data,
    });
  },
  remove: (id: number) => apiClient.delete<void>(`/api/images/${id}`),
};

export function imageSrc(image: ImageRef): string {
  return `${env.apiUrl.replace(/\/+$/, '')}${image.url}`;
}

/**
 * Supprime puis envoie les images, une requête à la fois. Ne s'arrête pas au
 * premier échec : le parent est déjà enregistré, autant sauver ce qui passe.
 * Renvoie un message récapitulatif, ou `null` si tout est passé.
 */
export async function applyImageChanges(parent: ImageParent, changes?: ImageChanges): Promise<string | null> {
  if (!changes) return null;

  let failed = 0;
  let lastError: unknown = null;

  for (const id of changes.removedImageIds) {
    try {
      await imagesApi.remove(id);
    } catch (err) {
      failed++;
      lastError = err;
    }
  }

  for (const image of changes.newImages) {
    try {
      await imagesApi.upload(image, parent);
    } catch (err) {
      failed++;
      lastError = err;
    }
  }

  if (failed === 0) return null;
  const label = failed > 1 ? `${failed} opérations sur les photos ont échoué` : 'Une opération sur les photos a échoué';
  return `${label} : ${formatImageError(lastError)}`;
}

/** Remonte le message métier du serveur (format refusé, limite atteinte…) plutôt qu'un message générique. */
export function formatImageError(err: unknown): string {
  if (err instanceof AxiosError) {
    const status = err.response?.status;
    const data = err.response?.data as { detail?: string; violations?: { message: string }[] } | undefined;
    if (err.code === 'ERR_NETWORK') return 'Impossible de joindre le serveur.';
    if (status === 403) return "Vous n'avez pas les droits nécessaires.";
    if (status === 413) return 'Image trop volumineuse pour le serveur.';
    if (status === 422) return data?.violations?.[0]?.message ?? data?.detail ?? 'Image refusée.';
  }
  return 'Une erreur est survenue.';
}
