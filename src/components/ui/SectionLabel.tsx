import { View, StyleSheet, Pressable } from 'react-native';
import type { ReactNode } from 'react';
import { Text } from './Text';
import { spacing } from '@/src/theme';
import { useAccent } from '@/src/theme/useAccent';

type Props = {
  children: ReactNode;
  action?: { label: string; onPress: () => void };
};

export function SectionLabel({ children, action }: Props) {
  const accent = useAccent();

  return (
    <View style={styles.row}>
      <Text variant="eyebrow">{children}</Text>
      {action ? (
        <Pressable onPress={action.onPress}>
          <Text variant="small" weight="600" color={accent.base}>
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
    paddingHorizontal: 6,
  },
});
