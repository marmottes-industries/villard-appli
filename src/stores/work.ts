import { useCallback, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import {
  worksApi,
  type Work,
  type WorkCreatePayload,
  type WorkUpdatePayload,
} from '@/src/api/work';
import { applyImageChanges, type ImageChanges } from '@/src/api/images';
import { useProperties } from '@/src/stores/properties';
import type { AsyncState } from './occupations';

/** Le logement actif est ajouté par le store : les écrans n'ont pas à le porter. */
export type WorkCreateInput = Omit<WorkCreatePayload, 'property'>;

export function useWork() {
  const { activePropertyIri } = useProperties();
  const [items, setItems] = useState<Work[]>([]);
  const [state, setState] = useState<AsyncState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    // Aucun logement actif (pas encore hydraté, ou utilisateur sans logement) :
    // on ne lance aucun appel, l'écran affiche son état vide.
    if (!activePropertyIri) {
      setItems([]);
      setState('idle');
      setErrorMessage(null);
      return;
    }
    setState('loading');
    setErrorMessage(null);
    try {
      const { data } = await worksApi.list(activePropertyIri);
      setItems(data);
      setState('success');
    } catch (err) {
      setState('error');
      setErrorMessage(formatError(err));
    }
  }, [activePropertyIri]);

  /**
   * Relit l'élément après envoi des images, pour récupérer leurs URLs signées.
   * Un échec sur les images n'annule pas l'enregistrement : il est renvoyé
   * dans `imageError` pour que l'écran le signale.
   */
  const syncImages = useCallback(async (item: Work, images?: ImageChanges): Promise<string | null> => {
    if (!images || (!images.newImages.length && !images.removedImageIds.length)) return null;
    const imageError = await applyImageChanges({ work: item['@id'] }, images);
    try {
      const { data } = await worksApi.get(item.id);
      setItems((prev) => prev.map((w) => (w.id === item.id ? data : w)));
    } catch {
      // Sans gravité : la liste se remettra à jour au prochain chargement.
    }
    return imageError;
  }, []);

  const create = useCallback(async (payload: WorkCreateInput, images?: ImageChanges) => {
    if (!activePropertyIri) throw new Error('Aucun logement actif.');
    const { data } = await worksApi.create({ ...payload, property: activePropertyIri });
    setItems((prev) => [data, ...prev]);
    const imageError = await syncImages(data, images);
    return { work: data, imageError };
  }, [activePropertyIri, syncImages]);

  const update = useCallback(async (id: number, payload: WorkUpdatePayload, images?: ImageChanges) => {
    const { data } = await worksApi.update(id, payload);
    setItems((prev) => prev.map((w) => (w.id === id ? data : w)));
    const imageError = await syncImages(data, images);
    return { work: data, imageError };
  }, [syncImages]);

  const remove = useCallback(async (id: number) => {
    await worksApi.remove(id);
    setItems((prev) => prev.filter((w) => w.id !== id));
  }, []);

  // Recharge au montage et à chaque bascule de logement.
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { items, state, errorMessage, fetchAll, create, update, remove };
}

function formatError(err: unknown): string {
  if (err instanceof AxiosError) {
    if (err.code === 'ERR_NETWORK') return 'Impossible de joindre le serveur.';
    if (err.response?.status === 403) return "Vous n'avez pas les droits nécessaires.";
  }
  return 'Une erreur est survenue.';
}
