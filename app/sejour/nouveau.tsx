import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, Card, Button } from '@/src/components/ui';
import { Icon } from '@/src/components/icons/Icon';
import { colors, spacing } from '@/src/theme';
import { useProperties } from '@/src/stores/properties';
import { PropertyEmptyState } from '@/src/components/PropertyEmptyState';

export default function NouveauSejour() {
  const router = useRouter();
  const { activeProperty, hydrating, hasProperties } = useProperties();

  // Réserver n'a pas de sens sans logement : état vide, aucun appel.
  if (hydrating || !hasProperties) {
    return <PropertyEmptyState eyebrow="Réservation" title="Nouveau séjour" pending={hydrating} />;
  }

  return (
    <Screen>
      <View style={styles.head}>
        <Button
          variant="ghost"
          onPress={() => router.back()}
          leftIcon={<Icon name="chevL" color={colors.ink} size={18} />}
          title="Retour"
          style={{ paddingHorizontal: 0 }}
        />
        <Text variant="eyebrow" style={{ marginTop: spacing.sm }}>{activeProperty?.name ?? 'Réservation'}</Text>
        <Text variant="h1" style={{ marginTop: spacing.xxs }}>Nouveau séjour</Text>
      </View>
      <View style={styles.body}>
        <Card>
          <View style={{ padding: spacing.lg }}>
            <Text variant="small" color={colors.ink3}>Formulaire (à brancher).</Text>
          </View>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.md },
  body: { paddingHorizontal: spacing.lg },
});
