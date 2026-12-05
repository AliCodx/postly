import EditorialText from '@/components/ui/EditorialText';
import HairlineDivider from '@/components/ui/HairlineDivider';
import { getPlatformById, POST_TYPES } from '@/constants/platforms';
import { colors, layout, radius, spacing } from '@/theme/tokens';
import type { PlatformId, PostType } from '@/types/global.types';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { View } from 'react-native';

interface PostPreviewProps {
  postType: PostType;
  caption: string;
  platforms: PlatformId[];
  mediaUri?: string;
}

export default function PostPreview({
  postType,
  caption,
  platforms,
  mediaUri,
}: PostPreviewProps) {
  if (!caption.trim() && platforms.length === 0 && !mediaUri) return null;

  const typeMeta = POST_TYPES.find((t) => t.id === postType);
  const channelNames = platforms
    .map((id) => getPlatformById(id)?.name)
    .filter((name): name is string => Boolean(name));

  const metaParts = [
    typeMeta?.label ?? postType,
    channelNames.length > 0 ? channelNames.join(', ') : 'No channels selected',
  ];

  return (
    <View style={{ marginTop: spacing.lg }}>
      <HairlineDivider variant="strong" style={{ marginBottom: spacing.base }} />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: spacing.sm,
        }}
      >
        <EditorialText variant="title">Preview</EditorialText>
        <EditorialText variant="meta" numberOfLines={1} style={{ flexShrink: 1, marginLeft: spacing.sm }}>
          {metaParts.join(' · ')}
        </EditorialText>
      </View>

      <View
        style={{
          paddingVertical: spacing.base,
          gap: spacing.md,
        }}
      >
        {mediaUri ? (
          <View
            style={{
              borderRadius: radius.sharp,
              borderWidth: layout.borderWidth,
              borderColor: colors.borderHairline,
              overflow: 'hidden',
              backgroundColor: colors.inkPrimary,
            }}
          >
            <Image
              source={{ uri: mediaUri }}
              style={{ width: '100%', height: 180 }}
              contentFit="cover"
              transition={200}
            />
            {postType !== 'image' ? (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(23, 22, 20, 0.25)',
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: radius.sharp,
                    borderWidth: layout.borderWidth,
                    borderColor: colors.bgPrimary,
                    backgroundColor: colors.inkPrimary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="play" size={18} color={colors.bgPrimary} />
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {caption.trim() ? (
          <EditorialText variant="body" numberOfLines={6}>
            {caption}
          </EditorialText>
        ) : (
          <EditorialText variant="secondary" color={colors.inkMuted}>
            Your caption will appear here.
          </EditorialText>
        )}
      </View>

      <HairlineDivider />
    </View>
  );
}
