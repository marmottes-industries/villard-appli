import { useCallback, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import {
  occupationsApi,
  type Occupation,
  type OccupationCreatePayload,
  type OccupationUpdatePayload,
} from '@/src/api/occupations';
import { useProperties } from '@/src/stores/properties';

export type AsyncState = 'idle' | 'loading' | 'error' | 'success';

/** Le logement actif est ajouté par le store : les écrans n'ont pas à le porter. */
export type OccupationCreateInput = Omit<OccupationCreatePayload, 'property'>;

export function useOccupations() {
  const { activePropertyIri } = useProperties();
  const [items, setItems] = useState<Occupation[]>([]);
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
      const { data } = await occupationsApi.list(activePropertyIri);
      setItems(data);
      setState('success');
    } catch (err) {
      setState('error');
      setErrorMessage(formatError(err));
    }
  }, [activePropertyIri]);

  const create = useCallback(async (payload: OccupationCreateInput) => {
    if (!activePropertyIri) throw new Error('Aucun logement actif.');
    const { data } = await occupationsApi.create({ ...payload, property: activePropertyIri });
    setItems((prev) => [...prev, data]);
    return data;
  }, [activePropertyIri]);

  const update = useCallback(async (id: number, payload: OccupationUpdatePayload) => {
    const { data } = await occupationsApi.update(id, payload);
    setItems((prev) => prev.map((o) => (o.id === id ? data : o)));
    return data;
  }, []);

  const remove = useCallback(async (id: number) => {
    await occupationsApi.remove(id);
    setItems((prev) => prev.filter((o) => o.id !== id));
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
