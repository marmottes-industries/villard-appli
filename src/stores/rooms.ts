import { useCallback, useEffect, useMemo, useState } from 'react';
import { AxiosError } from 'axios';
import { roomsApi, type Room, type RoomType } from '@/src/api/rooms';
import type { IconName } from '@/src/components/icons/Icon';
import { useProperties } from '@/src/stores/properties';
import type { AsyncState } from './occupations';

/**
 * L'API n'expose délibérément aucune icône : c'est une décision d'interface, et
 * le web et le mobile n'ont pas le même jeu disponible. Miroir de
 * `villard-front/src/utils/roomMeta.ts` — toute évolution s'applique deux fois.
 */
const META_BY_TYPE: Record<RoomType, { label: string; icon: IconName }> = {
  kitchen: { label: 'Cuisine', icon: 'dish' },
  bathroom: { label: 'Salle de bain', icon: 'bath' },
  toilet: { label: 'WC', icon: 'droplet' },
  bedroom: { label: 'Chambre', icon: 'linen' },
  living_room: { label: 'Salon', icon: 'leaf' },
  office: { label: 'Bureau', icon: 'note' },
  laundry: { label: 'Buanderie', icon: 'refresh' },
  hallway: { label: 'Couloir', icon: 'door' },
  garage: { label: 'Garage', icon: 'tools' },
  cellar: { label: 'Cave', icon: 'gear' },
  attic: { label: 'Combles', icon: 'stairs' },
  outdoor: { label: 'Extérieur', icon: 'sun' },
};

/** Pièce sans type, et groupe « Sans pièce » des listes. */
export const ROOM_FALLBACK_ICON: IconName = 'box';

export type DisplayRoom = Room & { icon: IconName; typeLabel: string | null };

function decorate(room: Room): DisplayRoom {
  const meta = room.type ? META_BY_TYPE[room.type] : null;
  return { ...room, icon: meta?.icon ?? ROOM_FALLBACK_ICON, typeLabel: meta?.label ?? null };
}

/**
 * Lecture seule : pas de `create` / `update` / `remove`. Le mobile n'a aucun
 * écran d'administration des logements, la gestion des pièces reste sur le web.
 */
export function useRooms() {
  const { activePropertyIri } = useProperties();
  const [all, setAll] = useState<DisplayRoom[]>([]);
  const [state, setState] = useState<AsyncState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    // Aucun logement actif : on ne lance aucun appel, l'écran affiche son état vide.
    if (!activePropertyIri) {
      setAll([]);
      setState('idle');
      setErrorMessage(null);
      return;
    }
    setState('loading');
    setErrorMessage(null);
    try {
      const { data } = await roomsApi.list(activePropertyIri);
      setAll(data.map(decorate));
      setState('success');
    } catch (err) {
      setState('error');
      setErrorMessage(formatError(err));
    }
  }, [activePropertyIri]);

  // Le gestionnaire décide de l'ordre : trier alphabétiquement placerait
  // « Chambre 10 » avant « Chambre 2 ».
  const items = useMemo(
    () =>
      all
        .filter((r) => !r.archived)
        .sort(
          (a, b) =>
            a.position - b.position ||
            a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }),
        ),
    [all],
  );

  const findByIri = useCallback(
    (iri: string): DisplayRoom | null => all.find((r) => r['@id'] === iri) ?? null,
    [all],
  );

  // Recharge au montage et à chaque bascule de logement.
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { items, state, errorMessage, fetchAll, findByIri };
}

function formatError(err: unknown): string {
  if (err instanceof AxiosError && err.code === 'ERR_NETWORK') {
    return 'Impossible de joindre le serveur.';
  }
  return 'Une erreur est survenue.';
}
