import { useCallback, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import {
  worksApi,
  type Work,
  type WorkCreatePayload,
  type WorkUpdatePayload,
} from '@/src/api/work';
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

  const create = useCallback(async (payload: WorkCreateInput) => {
    if (!activePropertyIri) throw new Error('Aucun logement actif.');
    const { data } = await worksApi.create({ ...payload, property: activePropertyIri });
    setItems((prev) => [data, ...prev]);
    return data;
  }, [activePropertyIri]);

  const update = useCallback(async (id: number, payload: WorkUpdatePayload) => {
    const { data } = await worksApi.update(id, payload);
    setItems((prev) => prev.map((w) => (w.id === id ? data : w)));
    return data;
  }, []);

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
