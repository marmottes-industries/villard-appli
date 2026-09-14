import { useState } from 'react';
import { View, Image, ScrollView, Pressable, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Text, Button } from '@/src/components/ui';
import { Icon } from '@/src/components/icons/Icon';
import { colors, spacing, radii } from '@/src/theme';
import { useAccent } from '@/src/theme/useAccent';
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
  imageSrc,
  type ImageRef,
  type PendingImage,
} from '@/src/api/images';

type Props = {
  existing: ImageRef[];
  newImages: PendingImage[];
  removedIds: number[];
  onChangeNewImages: (images: PendingImage[]) => void;
  onChangeRemovedIds: (ids: number[]) => void;
  disabled?: boolean;
};

/**
 * Édition des photos d'une note ou de travaux, sans rien envoyer : ajouts et
 * retraits restent en attente chez le parent jusqu'à l'enregistrement de la
 * modale. Fermer sans enregistrer ne laisse donc aucun fichier sur le serveur.
 */
export function ImageAttachments({
  existing, newImages, removedIds, onChangeNewImages, onChangeRemovedIds, disabled,
}: Props) {
  const accent = useAccent();
  const [localError, setLocalError] = useState<string | null>(null);

  const kept = existing.filter((i) => !removedIds.includes(i.id));
  const count = kept.length + newImages.length;
  const remaining = MAX_IMAGES - count;

  function addAssets(assets: ImagePicker.ImagePickerAsset[]) {
    const accepted: PendingImage[] = [];
    let error: string | null = null;

    for (const asset of assets) {
      const type = asset.mimeType ?? 'image/jpeg';
      if (!ACCEPTED_IMAGE_TYPES.includes(type)) {
        error = 'Format non supporté (JPEG, PNG ou WebP).';
        continue;
      }
      if (asset.fileSize && asset.fileSize > MAX_IMAGE_BYTES) {
        error = 'Photo trop lourde : 15 Mo maximum.';
        continue;
      }
      const extension = type.split('/')[1] === 'jpeg' ? 'jpg' : type.split('/')[1];
      accepted.push({
        uri: asset.uri,
        name: asset.fileName ?? `photo-${Date.now()}-${accepted.length}.${extension}`,
        type,
        file: asset.file,
      });
    }

    if (accepted.length > remaining) {
      error = `${MAX_IMAGES} photos maximum : seules les premières ont été ajoutées.`;
    }

    setLocalError(error);
    onChangeNewImages([...newImages, ...accepted.slice(0, Math.max(0, remaining))]);
  }

  async function pickFromLibrary() {
    setLocalError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
      // iOS : convertit les HEIC en JPEG, que le serveur sait lire.
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (!result.canceled) addAssets(result.assets);
  }

  async function takePhoto() {
    setLocalError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setLocalError("Accès à l'appareil photo refusé. Autorise-le dans les réglages du téléphone.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled) addAssets(result.assets);
  }

  const full = remaining <= 0;

  return (
    <View style={styles.wrap}>
      {count > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {kept.map((image) => (
            <View key={image.id} style={styles.tile}>
              <Image source={{ uri: imageSrc(image) }} style={styles.img} />
              <RemoveButton
                disabled={disabled}
                onPress={() => {
                  setLocalError(null);
                  onChangeRemovedIds([...removedIds, image.id]);
                }}
              />
            </View>
          ))}
          {newImages.map((image, index) => (
            <View key={`${image.uri}-${index}`} style={[styles.tile, styles.pending]}>
              <Image source={{ uri: image.uri }} style={styles.img} />
              <View style={[styles.badge, { backgroundColor: accent.base }]}>
                <Text variant="small" weight="700" color={accent.onAccent} style={styles.badgeText}>Nouvelle</Text>
              </View>
              <RemoveButton
                disabled={disabled}
                onPress={() => {
                  setLocalError(null);
                  onChangeNewImages(newImages.filter((_, i) => i !== index));
                }}
              />
            </View>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.actions}>
        <Button
          size="sm"
          title="Galerie"
          onPress={pickFromLibrary}
          disabled={disabled || full}
          leftIcon={<Icon name="image" size={14} color={colors.ink2} />}
        />
        <Button
          size="sm"
          title="Appareil photo"
          onPress={takePhoto}
          disabled={disabled || full}
          leftIcon={<Icon name="camera" size={14} color={colors.ink2} />}
        />
        <Text variant="small" color={colors.ink3} style={styles.count}>{count} / {MAX_IMAGES}</Text>
      </View>

      {localError ? (
        <Text variant="small" weight="600" color={colors.replace}>{localError}</Text>
      ) : null}
    </View>
  );
}

function RemoveButton({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6} style={styles.remove}>
      <Icon name="x" size={13} color={colors.white} />
    </Pressable>
  );
}

const TILE = 84;

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: { gap: spacing.xs },
  tile: {
    width: TILE, height: TILE, borderRadius: radii.sm, overflow: 'hidden',
    backgroundColor: colors.card3, borderWidth: 1, borderColor: colors.line,
  },
  pending: { borderStyle: 'dashed', borderColor: colors.line3 },
  img: { width: '100%', height: '100%' },
  remove: {
    position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: radii.pill,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(27,39,31,0.72)',
  },
  badge: { position: 'absolute', left: 4, bottom: 4, paddingHorizontal: 6, borderRadius: radii.pill },
  badgeText: { fontSize: 10.5 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  count: { marginLeft: 'auto' },
});
