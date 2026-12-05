import EditorialText from '@/components/ui/EditorialText';
import HairlineDivider from '@/components/ui/HairlineDivider';
import { getPlatformById, POST_TYPES } from '@/constants/platforms';
import type { PublishedPost } from '@/features/posts/types/post.types';
import { colors, layout, radius, spacing } from '@/theme/tokens';
import type { PostType } from '@/types/global.types';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';

interface HistoryCardProps {
  post: PublishedPost;
  onPress?: (post: PublishedPost) => void;
}

function getTypeIcon(type: PostType): React.ComponentProps<typeof Ionicons>['name'] {
  switch (type) {
    case 'image':
      return 'image-outline';
    case 'short':
      return 'phone-portrait-outline';
    case 'video':
      return 'videocam-outline';
  }
}

function formatTime24h(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '--:--';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getSummaryStatus(post: PublishedPost): {
  label: string;
  isError: boolean;
} {
  if (post.platforms.length === 0) {
    return { label: 'Draft · Not published', isError: false };
  }

  const hasFailed = post.platforms.some((p) => p.status === 'failed');
  const hasProcessing = post.platforms.some((p) => p.status === 'processing');
  const hasPending = post.platforms.some((p) => p.status === 'pending');
  const allPublished = post.platforms.every((p) => p.status === 'published');

  if (allPublished) return { label: 'Published', isError: false };
  if (hasFailed && post.platforms.some((p) => p.status === 'published')) {
    return { label: 'Partial failure', isError: true };
  }
  if (hasFailed) return { label: 'Failed', isError: true };
  if (hasProcessing) return { label: 'Processing', isError: false };
  if (hasPending) return { label: 'Pending', isError: false };
  return { label: 'Published', isError: false };
}

export default function HistoryCard({ post, onPress }: HistoryCardProps) {
  const typeMeta = POST_TYPES.find((t) => t.id === post.type);
  const channelNames = post.platforms
    .map((pp) => getPlatformById(pp.platformId)?.name)
    .filter((name): name is string => Boolean(name));

  const statusInfo = getSummaryStatus(post);
  const prefixMeta =
    post.platforms.length === 0
      ? typeMeta?.shortLabel ?? post.type
      : [typeMeta?.shortLabel ?? post.type, channelNames.join(', ')].join(' · ');

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={post.caption || 'View post details'}
        onPress={() => onPress?.(post)}
        style={({ pressed }) => ({
          minHeight: 68,
          paddingHorizontal: spacing.screen,
          paddingVertical: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
        })}
      >
        {/* Left sharp thumbnail or monochrome type square */}
        {post.mediaUri ? (
          <Image
            source={{ uri: post.mediaUri }}
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.sharp,
              borderWidth: layout.borderWidth,
              borderColor: colors.borderHairline,
              backgroundColor: colors.bgSubtle,
            }}
            contentFit="cover"
          />
        ) : (
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.sharp,
              borderWidth: layout.borderWidth,
              borderColor: colors.borderHairline,
              backgroundColor: colors.bgSubtle,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons
              name={getTypeIcon(post.type)}
              size={18}
              color={colors.inkPrimary}
            />
          </View>
        )}

        {/* Center caption & single-line metadata */}
        <View style={{ flex: 1 }}>
          <EditorialText variant="bodyMedium" numberOfLines={2}>
            {post.caption.trim() || 'Untitled post'}
          </EditorialText>
          <EditorialText
            variant="meta"
            numberOfLines={1}
            style={{ marginTop: 2 }}
          >
            {`${prefixMeta} · `}
            <EditorialText
              variant="meta"
              color={statusInfo.isError ? colors.accent : colors.inkMuted}
            >
              {statusInfo.label}
            </EditorialText>
          </EditorialText>
        </View>

        {/* Right mono timestamp + subtle chevron */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
          }}
        >
          <EditorialText variant="mono" color={colors.inkFaint}>
            {formatTime24h(post.createdAt)}
          </EditorialText>
          <Ionicons
            name="chevron-forward"
            size={16}
            color={colors.inkFaint}
          />
        </View>
      </Pressable>
      <HairlineDivider />
    </View>
  );
}
