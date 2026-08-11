import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui';
import { Icon } from '@/src/components/icons/Icon';
import { colors, radii, shadows, spacing } from '@/src/theme';
import { useAccent } from '@/src/theme/useAccent';
import { useProperties } from '@/src/stores/properties';

type Props = {
  open: boolean;
  onClose: () => void;
};

/**
 * Sélecteur de logement actif. En mono-logement il ne s'affiche pas : c'est
 * l'appelant qui masque le point d'entrée (cf. `UserPill`), et ce garde-fou
 * évite d'ouvrir une liste à un seul choix.
 */
export function PropertySwitcher({ open, onClose }: Props) {
  const { properties, activeProperty, isMulti, setActive } = useProperties();
  const accent = useAccent();

  if (!isMulti) return null;

  function choose(id: number) {
    setActive(id);
    onClose();
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Icon name="pin" size={16} color={accent.base} />
            <Text variant="eyebrow">Logement</Text>
          </View>
          <ScrollView bounces={false}>
            {properties.map((p) => {
              const on = p.id === activeProperty?.id;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => choose(p.id)}
                  style={({ pressed }) => [
                    styles.row,
                    on && { backgroundColor: accent.bg },
                    pressed && { backgroundColor: colors.card3 },
                  ]}
                >
                  <View style={[styles.dot, { backgroundColor: p.accentHex }]} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text variant="body" weight="700" numberOfLines={1}>{p.name}</Text>
                    <Text variant="small" color={colors.ink3} numberOfLines={1}>{p.city}</Text>
                  </View>
                  {on ? <Icon name="check" size={16} color={accent.base} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
    padding: spacing.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '70%',
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: spacing.xs,
    ...shadows.sh3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    marginHorizontal: spacing.xs,
    marginVertical: spacing.xxs,
  },
  // La pastille reprend l'accent de chaque logement, pas celui de l'actif :
  // c'est ce qui rend la liste lisible d'un coup d'œil.
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
