import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/src/stores/auth';
import { storage } from '@/src/lib/storage';
import type { PropertyRole, PropertySummary } from '@/src/api/properties';

export const ACTIVE_PROPERTY_KEY = 'active_property_id';

type PropertyState = {
  /** Logements de l'utilisateur, archivés exclus. */
  properties: PropertySummary[];
  activeProperty: PropertySummary | null;
  /** IRI du logement actif — à propager en `?property=` et dans les créations. */
  activePropertyIri: string | null;
  activeRole: PropertyRole | null;
  canManageActive: boolean;
  hasProperties: boolean;
  /** `true` seulement à partir de deux logements : sinon pas de sélecteur. */
  isMulti: boolean;
  hydrating: boolean;
  setActive: (id: number) => void;
};

const PropertyContext = createContext<PropertyState | null>(null);

export function PropertyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [storedId, setStoredId] = useState<number | null>(null);
  const [storageRead, setStorageRead] = useState(false);

  useEffect(() => {
    (async () => {
      const raw = await storage.getItem(ACTIVE_PROPERTY_KEY);
      const parsed = raw === null ? NaN : Number(raw);
      setStoredId(Number.isFinite(parsed) ? parsed : null);
      setStorageRead(true);
    })();
  }, []);

  // Tant que le profil n'est pas chargé, on ne sait rien des appartenances :
  // conclure « aucun logement » à ce moment-là afficherait un faux état vide.
  const hydrating = !storageRead || !user;

  // La liste vient des appartenances de `/api/me` : aucun appel supplémentaire.
  // Les logements archivés restent lisibles côté API, c'est au client de les masquer.
  const memberships = useMemo(
    () => (user?.memberships ?? []).filter((m) => !m.property.archived),
    [user],
  );

  const properties = useMemo(() => memberships.map((m) => m.property), [memberships]);

  // Repli sur le premier logement disponible si l'identifiant mémorisé a disparu
  // (logement retiré ou archivé depuis le dernier lancement).
  const activeMembership = useMemo(
    () => memberships.find((m) => m.property.id === storedId) ?? memberships[0] ?? null,
    [memberships, storedId],
  );

  const setActive = useCallback((id: number) => {
    setStoredId(id);
    void storage.setItem(ACTIVE_PROPERTY_KEY, String(id));
  }, []);

  // Réaligne le stockage quand le repli a désigné un autre logement que celui mémorisé.
  useEffect(() => {
    if (hydrating || !activeMembership) return;
    if (activeMembership.property.id === storedId) return;
    setActive(activeMembership.property.id);
  }, [hydrating, activeMembership, storedId, setActive]);

  const isAdmin = user?.roles?.includes('ROLE_ADMIN') ?? false;

  const value = useMemo<PropertyState>(() => {
    // Tant que l'identifiant mémorisé n'est pas relu, on n'expose aucun logement
    // actif : sans ça, le premier chargement partirait sur le mauvais logement.
    const active = hydrating ? null : activeMembership;
    return {
      properties,
      activeProperty: active?.property ?? null,
      activePropertyIri: active?.property['@id'] ?? null,
      activeRole: active?.role ?? null,
      canManageActive: isAdmin || active?.role === 'manager',
      hasProperties: properties.length > 0,
      isMulti: properties.length > 1,
      hydrating,
      setActive,
    };
  }, [properties, activeMembership, hydrating, isAdmin, setActive]);

  return <PropertyContext.Provider value={value}>{children}</PropertyContext.Provider>;
}

export function useProperties() {
  const ctx = useContext(PropertyContext);
  if (!ctx) throw new Error('useProperties must be used inside PropertyProvider');
  return ctx;
}

export type PropertyGate = 'pending' | 'ready' | 'empty';

/**
 * État du logement pour un écran métier : `pending` tant qu'on ne sait pas,
 * `empty` quand l'utilisateur n'est membre d'aucun logement (aucun appel métier
 * n'est alors lancé), `ready` sinon.
 */
export function usePropertyGate(): PropertyGate {
  const { hydrating, hasProperties } = useProperties();
  if (hydrating) return 'pending';
  return hasProperties ? 'ready' : 'empty';
}
