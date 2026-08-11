import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Card, Screen, Text } from '@/src/components/ui';
import { Icon } from '@/src/components/icons/Icon';
import { colors, spacing } from '@/src/theme';
import { useAccent } from '@/src/theme/useAccent';
import { useAuth } from '@/src/stores/auth';

type Props = {
  eyebrow: string;
  title: string;
  /** `true` tant qu'on ne sait pas encore si l'utilisateur a un logement. */
  pending?: boolean;
};

/**
 * Écran de repli quand l'utilisateur n'est rattaché à aucun logement. Il ne
 * déclenche aucun appel : les stores métier restent au repos tant qu'aucun
 * logement n'est actif.
 */
export function PropertyEmptyState({ eyebrow, title, pending }: Props) {
  const accent = useAccent();
  const { refreshUser } = useAuth();

  // Les appartenances viennent de `/api/me` : recharger le profil est la seule
  // façon de sortir de cet écran (utile si l'appel a échoué au démarrage).
  async function retry() {
    try { await refreshUser(); } catch { /* l'intercepteur gère le 401 */ }
  }

  return (
    <Screen onRefresh={retry}>
      <View style={styles.head}>
        <Text variant="eyebrow">{eyebrow}</Text>
        <Text variant="h1" style={{ marginTop: spacing.xxs }}>{title}</Text>
      </View>
      <View style={styles.body}>
        <Card>
          <View style={styles.center}>
            {pending ? (
              <ActivityIndicator color={accent.base} />
            ) : (
              <>
                <Icon name="pin" size={26} color={colors.ink3} />
                <Text variant="body" weight="700" style={{ marginTop: spacing.sm }}>
                  Aucun logement
                </Text>
                <Text
                  variant="small"
                  color={colors.ink3}
                  style={{ marginTop: spacing.xs, textAlign: 'center' }}
                >
                  Ton compte n&apos;est rattaché à aucun logement. Demande à un
                  gestionnaire de t&apos;y ajouter, puis relance l&apos;application.
                </Text>
              </>
            )}
          </View>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.md },
  body: { paddingHorizontal: spacing.lg },
  center: { padding: spacing.xxl, alignItems: 'center' },
});
