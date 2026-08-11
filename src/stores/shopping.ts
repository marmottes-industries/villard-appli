import { useCallback, useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import {
  shoppingApi,
  type ShoppingItem,
  type ShoppingCreatePayload,
  type ShoppingUpdatePayload,
} from '@/src/api/shopping';
import { useProperties } from '@/src/stores/properties';
import type { AsyncState } from './occupations';

/** Le logement actif est ajouté par le store : les écrans n'ont pas à le porter. */
export type ShoppingCreateInput = Omit<ShoppingCreatePayload, 'property'>;

export function useShopping() {
  const { activePropertyIri } = useProperties();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [state, setState] = useState<AsyncState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Miroir de `items` lu par le patch optimiste (voir plus bas). Synchronisé en
  // effet plutôt qu'en rendu : le rendu doit rester pur.
  const itemsRef = useRef<ShoppingItem[]>(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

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
      const { data } = await shoppingApi.list(activePropertyIri);
      setItems(data);
      setState('success');
    } catch (err) {
      setState('error');
      setErrorMessage(formatError(err));
    }
  }, [activePropertyIri]);

  const create = useCallback(async (payload: ShoppingCreateInput) => {
    if (!activePropertyIri) throw new Error('Aucun logement actif.');
    const { data } = await shoppingApi.create({ ...payload, property: activePropertyIri });
    setItems((prev) => [...prev, data]);
    return data;
  }, [activePropertyIri]);

  const update = useCallback(async (id: number, payload: ShoppingUpdatePayload) => {
    const { data } = await shoppingApi.update(id, payload);
    setItems((prev) => prev.map((i) => (i.id === id ? data : i)));
    return data;
  }, []);

  // Ne pas lire `previous` depuis l'updater de setItems : il n'est pas exécuté
  // de façon synchrone, l'appel API serait court-circuité (PATCH jamais envoyé).
  // On passe par une ref plutôt que par `items` en dépendance : la fonction reste
  // stable d'un rendu à l'autre et ne peut pas capturer une liste périmée
  // (typiquement juste après une bascule de logement).
  const patch = useCallback(async (id: number, payload: ShoppingUpdatePayload) => {
    const previous = itemsRef.current.find((i) => i.id === id);
    if (!previous) return;
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...payload } : i)));
    try {
      const { data } = await shoppingApi.update(id, payload);
      setItems((prev) => prev.map((i) => (i.id === id ? data : i)));
      return data;
    } catch (err) {
      setItems((current) => current.map((i) => (i.id === id ? previous : i)));
      throw err;
    }
  }, []);

  const remove = useCallback(async (id: number) => {
    await shoppingApi.remove(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  // Recharge au montage et à chaque bascule de logement.
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { items, state, errorMessage, fetchAll, create, update, patch, remove };
}

function formatError(err: unknown): string {
  if (err instanceof AxiosError) {
    if (err.code === 'ERR_NETWORK') return 'Impossible de joindre le serveur.';
    if (err.response?.status === 403) return "Vous n'avez pas les droits nécessaires.";
  }
  return 'Une erreur est survenue.';
}
