import { useState } from 'react';
import {
  View, Image, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui';
import { Icon } from '@/src/components/icons/Icon';
import { colors, spacing, radii } from '@/src/theme';
import { imageSrc, type ImageRef } from '@/src/api/images';

type Props = {
  images: ImageRef[];
  max?: number;
};

/**
 * Miniatures en lecture seule sur une carte. Un appui ouvre la visionneuse
 * plein écran, sans déclencher l'édition de la carte.
 */
export function ImageStrip({ images, max = 3 }: Props) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (!images.length) return null;

  const shown = images.slice(0, max);
  const hidden = images.length - shown.length;

  return (
    <>
      <View style={styles.strip}>
        {shown.map((image, index) => (
          <Pressable key={image.id} onPress={() => setOpenIndex(index)} style={styles.thumb}>
            <Image source={{ uri: imageSrc(image) }} style={styles.img} />
            {hidden > 0 && index === shown.length - 1 ? (
              <View style={styles.more}>
                <Text variant="body" weight="700" color={colors.white}>+{hidden}</Text>
              </View>
            ) : null}
          </Pressable>
        ))}
      </View>

      {/* Monté à chaque ouverture : `contentOffset` n'agit qu'au premier rendu. */}
      {openIndex !== null ? (
        <ImageViewer images={images} index={openIndex} onClose={() => setOpenIndex(null)} />
      ) : null}
    </>
  );
}

function ImageViewer({ images, index, onClose }: { images: ImageRef[]; index: number; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(index);

  return (
    <Modal
      visible
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.viewer}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: index * width, y: 0 }}
          onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {images.map((image) => (
            <Pressable key={image.id} onPress={onClose} style={{ width, height }}>
              <Image source={{ uri: imageSrc(image) }} style={{ width, height }} resizeMode="contain" />
            </Pressable>
          ))}
        </ScrollView>

        <View style={[styles.viewerBar, { top: insets.top + spacing.sm }]}>
          <Text variant="small" weight="700" color={colors.white}>
            {current + 1} / {images.length}
          </Text>
          <Pressable onPress={onClose} hitSlop={10} style={styles.close}>
            <Icon name="x" size={20} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', gap: spacing.xxs + 2 },
  thumb: {
    width: 64, height: 64, borderRadius: radii.sm, overflow: 'hidden',
    backgroundColor: colors.card3, borderWidth: 1, borderColor: colors.line,
  },
  img: { width: '100%', height: '100%' },
  more: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(27,39,31,0.55)',
  },
  viewer: { flex: 1, backgroundColor: colors.black },
  viewerBar: {
    position: 'absolute', left: spacing.lg, right: spacing.lg,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  close: {
    width: 36, height: 36, borderRadius: radii.pill,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)',
  },
});
