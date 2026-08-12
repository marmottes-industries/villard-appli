import { useMemo, useState } from 'react';
import { View, StyleSheet, Pressable, ActivityIndicator, ScrollView, TextInput } from 'react-native';
import { AxiosError } from 'axios';
import { Screen, Text, Card, Button, Tag } from '@/src/components/ui';
import { Icon } from '@/src/components/icons/Icon';
import { colors, spacing, radii } from '@/src/theme';
import { useAccent } from '@/src/theme/useAccent';
import { useInventory } from '@/src/stores/inventory';
import { useRooms, ROOM_FALLBACK_ICON, type DisplayRoom } from '@/src/stores/rooms';
import { useAuth } from '@/src/stores/auth';
import { useProperties, usePropertyGate } from '@/src/stores/properties';
import { PropertyEmptyState } from '@/src/components/PropertyEmptyState';
import { InventoryItemModal, type ModalInitial } from '@/src/components/inventory/InventoryItemModal';
import type { InventoryItem, InvState } from '@/src/api/inventory';

// Sentinelle du groupe « Sans pièce » : un article peut n'en avoir aucune, et il
// doit rester visible — sinon ceux créés par un build pas encore à jour, ou dont
// la pièce a été supprimée, disparaissent silencieusement.
const UNASSIGNED = '__none__';

type RoomFilter = 'all' | typeof UNASSIGNED | string;
type StateFilter = InvState | 'all';

const STATE_FILTERS: [StateFilter, string][] = [
  ['all', 'Tout'],
  ['ok', 'Bon'],
  ['worn', 'Usé'],
  ['replace', 'À remplacer'],
];

const STATE_TAG: Record<InvState, { tone: 'ok' | 'worn' | 'replace'; label: string }> = {
  ok: { tone: 'ok', label: 'Bon état' },
  worn: { tone: 'worn', label: 'Usé' },
  replace: { tone: 'replace', label: 'À remplacer' },
};

export default function InventaireScreen() {
  const accent = useAccent();
  const inventory = useInventory();
  const rooms = useRooms();
  const { user } = useAuth();
  const { activeProperty, isMulti } = useProperties();
  const propertyGate = usePropertyGate();
  const isAdmin = user?.roles.includes('ROLE_ADMIN') ?? false;

  const [room, setRoom] = useState<RoomFilter>('all');
  const [stateFilter, setStateFilter] = useState<StateFilter>('all');
  const [query, setQuery] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitial, setModalInitial] = useState<ModalInitial | null>(null);

  const initial =
    inventory.state === 'loading' || rooms.state === 'loading'
      ? 'loading'
      : inventory.state === 'error' || rooms.state === 'error'
        ? 'error'
        : 'ready';

  const counts = useMemo(() => ({
    total: inventory.items.reduce((s, i) => s + i.quantity, 0),
    refs: inventory.items.length,
    ok: inventory.items.filter((i) => i.state === 'ok').length,
    worn: inventory.items.filter((i) => i.state === 'worn').length,
    replace: inventory.items.filter((i) => i.state === 'replace').length,
  }), [inventory.items]);

  function matchesRoom(item: InventoryItem) {
    if (room === 'all') return true;
    if (room === UNASSIGNED) return item.room === null;
    return item.room === room;
  }

  const filtered = useMemo<InventoryItem[]>(() => {
    const q = query.trim().toLowerCase();
    return inventory.items
      .filter((i) =>
        matchesRoom(i) &&
        (stateFilter === 'all' || i.state === stateFilter) &&
        (q === '' || `${i.name} ${i.location ?? ''} ${i.note ?? ''}`.toLowerCase().includes(q))
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }));
  }, [inventory.items, room, stateFilter, query]);

  const visibleRooms = useMemo<DisplayRoom[]>(() => {
    const used = new Set(inventory.items.map((i) => i.room));
    if (room !== 'all' && room !== UNASSIGNED) used.add(room);
    return rooms.items.filter((r) => used.has(r['@id']));
  }, [inventory.items, rooms.items, room]);

  const hasUnassigned = useMemo(
    () => inventory.items.some((i) => i.room === null),
    [inventory.items],
  );

  const roomsShown = room === 'all' || room === UNASSIGNED
    ? visibleRooms
    : visibleRooms.filter((r) => r['@id'] === room);

  // Un seul jeu de groupes plutôt qu'une boucle plus un bloc « Sans pièce »
  // dupliqué : le rendu d'une section est identique dans les deux cas.
  const groups = useMemo(() => {
    const byRoom = roomsShown.map((r) => ({
      key: r['@id'],
      name: r.name,
      icon: r.icon,
      items: filtered.filter((i) => i.room === r['@id']),
    }));

    const showUnassigned = hasUnassigned && (room === 'all' || room === UNASSIGNED);
    if (!showUnassigned) return byRoom;

    // Toujours en dernier : ces articles attendent d'être rangés.
    return [
      ...byRoom,
      {
        key: UNASSIGNED,
        name: 'Sans pièce',
        icon: ROOM_FALLBACK_ICON,
        items: filtered.filter((i) => i.room === null),
      },
    ];
  }, [roomsShown, filtered, hasUnassigned, room]);

  function openNew() {
    setModalInitial({
      mode: 'create',
      defaultRoom: room !== 'all' && room !== UNASSIGNED ? room : undefined,
    });
    setModalOpen(true);
  }

  function openEdit(item: InventoryItem) {
    setModalInitial({ mode: 'edit', item });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setModalInitial(null);
  }

  async function onSubmit(payload: {
    id: number | null;
    name: string;
    quantity: number;
    state: InvState;
    location: string | null;
    note: string | null;
    room: string | null;
  }) {
    setActionError(null);
    try {
      if (payload.id === null) {
        await inventory.create(payload);
      } else {
        await inventory.update(payload.id, payload);
      }
      closeModal();
    } catch (err) {
      setActionError(formatError(err));
    }
  }

  async function onRemove(id: number) {
    setActionError(null);
    try {
      await inventory.remove(id);
      closeModal();
    } catch (err) {
      setActionError(formatError(err));
    }
  }

  async function retry() {
    await Promise.all([inventory.fetchAll(), rooms.fetchAll()]);
  }

  const propertyLabel = activeProperty?.name ?? "Suivi d'inventaire";

  // Aucun logement rattaché : état vide explicite, et surtout aucun appel métier.
  if (propertyGate !== 'ready') {
    return <PropertyEmptyState eyebrow={propertyLabel} title="Inventaire" pending={propertyGate === 'pending'} />;
  }

  return (
    <Screen onRefresh={retry}>
      <View style={styles.head}>
        <Text variant="eyebrow">{propertyLabel}</Text>
        <Text variant="h1" style={{ marginTop: spacing.xxs }}>Inventaire</Text>
      </View>

      <View style={styles.body}>
        {initial === 'loading' ? (
          <Card>
            <View style={styles.center}><ActivityIndicator color={accent.base} /></View>
          </Card>
        ) : initial === 'error' ? (
          <Card>
            <View style={styles.center}>
              <Text variant="small" color={colors.replace}>
                {inventory.errorMessage ?? rooms.errorMessage ?? 'Erreur de chargement.'}
              </Text>
              <Button title="Réessayer" onPress={retry} style={{ marginTop: spacing.sm }} />
            </View>
          </Card>
        ) : (
          <>
            <View style={styles.searchRow}>
              <View style={styles.search}>
                <Icon name="search" size={15} color={colors.ink3} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Rechercher…"
                  placeholderTextColor={colors.ink4}
                  style={styles.searchInput}
                />
              </View>
              <Button
                variant="primary"
                onPress={openNew}
                leftIcon={<Icon name="plus" size={15} color="#fff" />}
                title="Ajouter"
              />
            </View>

            <View style={styles.summary}>
              <SumCard label="ARTICLES" value={counts.total} sub={`${counts.refs} réfs`} />
              <SumCard label="BON ÉTAT" value={counts.ok} tint={colors.ok} sub="" />
              <SumCard label="USÉ" value={counts.worn} tint={colors.worn} sub="" />
              <SumCard
                label="À REMPLACER"
                value={counts.replace}
                tint={colors.replace}
                sub={counts.replace > 0 ? 'action requise' : 'OK'}
              />
            </View>

            {actionError ? (
              <View style={styles.errorBox}>
                <Icon name="alert" size={15} color="#8c3a2e" />
                <Text variant="small" weight="600" color="#8c3a2e">{actionError}</Text>
              </View>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              <Chip on={room === 'all'} onPress={() => setRoom('all')} label="Tout" />
              {visibleRooms.map((r) => (
                <Chip
                  key={r['@id']}
                  on={room === r['@id']}
                  onPress={() => setRoom(r['@id'])}
                  label={r.name}
                  iconName={r.icon}
                />
              ))}
              {hasUnassigned ? (
                <Chip
                  on={room === UNASSIGNED}
                  onPress={() => setRoom(UNASSIGNED)}
                  label="Sans pièce"
                  iconName={ROOM_FALLBACK_ICON}
                />
              ) : null}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.segRow}
            >
              {STATE_FILTERS.map(([v, label]) => (
                <Pressable
                  key={v}
                  onPress={() => setStateFilter(v)}
                  style={[styles.seg, stateFilter === v && { backgroundColor: accent.base, borderColor: accent.base }]}
                >
                  <Text variant="small" weight="700" color={stateFilter === v ? '#fff' : colors.ink2}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {groups.map((g) => {
              const items = g.items;
              if (!items.length) return null;
              return (
                <View key={g.key} style={{ marginTop: spacing.md }}>
                  <View style={styles.catHead}>
                    <Icon name={g.icon} size={16} color={accent.base} />
                    <Text variant="h3" style={{ fontSize: 16 }}>{g.name}</Text>
                    <Text variant="mono" color={colors.ink3} style={{ marginLeft: 'auto' }}>
                      {items.length} réf.
                    </Text>
                  </View>
                  <Card>
                    {items.map((it, idx) => (
                      <Pressable
                        key={it.id}
                        onPress={() => openEdit(it)}
                        style={[
                          styles.row,
                          idx < items.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.line },
                        ]}
                      >
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text variant="body" weight="600" numberOfLines={1}>{it.name}</Text>
                          {it.location ? (
                            <View style={styles.locRow}>
                              <Icon name="pin" size={11} color={colors.ink3} />
                              <Text variant="small" color={colors.ink3} numberOfLines={1}>
                                {it.location}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Tag
                          label={STATE_TAG[it.state].label}
                          tone={STATE_TAG[it.state].tone}
                          withDot
                        />
                        <Text variant="body" weight="700" color={colors.ink2} style={styles.qty}>
                          {it.quantity}
                        </Text>
                      </Pressable>
                    ))}
                  </Card>
                </View>
              );
            })}

            {!filtered.length ? (
              <View style={styles.empty}>
                <Icon name="search" size={24} color={colors.ink3} />
                <Text variant="small" color={colors.ink3} style={{ marginTop: spacing.xs }}>
                  Aucun article ne correspond.
                </Text>
              </View>
            ) : null}
          </>
        )}
      </View>

      <InventoryItemModal
        propertyName={isMulti ? activeProperty?.name : null}
        open={modalOpen}
        initial={modalInitial}
        rooms={rooms.items}
        canDelete={isAdmin && modalInitial?.mode === 'edit'}
        onClose={closeModal}
        onSubmit={onSubmit}
        onRemove={onRemove}
      />
    </Screen>
  );
}

function SumCard({ label, value, sub, tint }: { label: string; value: number; sub: string; tint?: string }) {
  return (
    <View style={styles.sumCard}>
      <Text variant="mono" color={tint ?? colors.ink3} style={{ fontSize: 9.5 }}>{label}</Text>
      <Text variant="h3" style={{ fontSize: 22, marginTop: 2 }}>{value}</Text>
      {sub ? <Text variant="small" color={colors.ink3} style={{ fontSize: 11 }}>{sub}</Text> : null}
    </View>
  );
}

function Chip({ on, onPress, label, iconName }: { on: boolean; onPress: () => void; label: string; iconName?: React.ComponentProps<typeof Icon>['name'] }) {
  const accent = useAccent();
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && { backgroundColor: accent.base, borderColor: accent.base }]}>
      {iconName ? <Icon name={iconName} size={13} color={on ? '#fff' : colors.ink2} /> : null}
      <Text variant="small" weight="700" color={on ? '#fff' : colors.ink2}>{label}</Text>
    </Pressable>
  );
}

function formatError(err: unknown): string {
  if (err instanceof AxiosError) {
    if (err.response?.status === 403) return 'Action non autorisée.';
    if (err.response?.status === 422) return 'Données invalides.';
    if (err.code === 'ERR_NETWORK') return 'Impossible de joindre le serveur.';
  }
  return 'Une erreur est survenue.';
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.md },
  body: { paddingHorizontal: spacing.lg, gap: spacing.xs },
  center: { padding: spacing.xl, alignItems: 'center' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.md },
  search: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingHorizontal: spacing.md, height: 38, borderRadius: radii.md,
    borderWidth: 1, borderColor: colors.line2, backgroundColor: colors.card,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: colors.ink, paddingVertical: 0 },
  summary: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  sumCard: {
    flex: 1, padding: spacing.sm, borderRadius: radii.md, borderWidth: 1,
    borderColor: colors.line, backgroundColor: colors.card2,
  },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    padding: spacing.sm, borderRadius: radii.md, backgroundColor: colors.replaceBg,
    marginBottom: spacing.sm,
  },
  chipsRow: { gap: spacing.xs, paddingVertical: 6 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: spacing.md, height: 30, borderRadius: radii.pill,
    borderWidth: 1, borderColor: colors.line2, backgroundColor: colors.card,
  },
  segRow: { gap: 0, paddingVertical: 4 },
  seg: {
    paddingHorizontal: spacing.md, height: 30, borderRadius: radii.sm,
    alignItems: 'center', justifyContent: 'center', marginRight: 6,
    borderWidth: 1, borderColor: colors.line2, backgroundColor: colors.card,
  },
  catHead: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    marginBottom: spacing.xs, marginTop: spacing.sm, paddingHorizontal: 2,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
  },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  qty: { minWidth: 26, textAlign: 'right' },
  empty: { padding: spacing.xl, alignItems: 'center' },
});
