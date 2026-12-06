import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialText from '@/components/ui/EditorialText';
import HairlineDivider from '@/components/ui/HairlineDivider';
import PlatformIcon from '@/components/ui/PlatformIcon';
import { PLATFORMS, POST_TYPES } from '@/constants/platforms';
import { colors, layout, radius, spacing } from '@/theme/tokens';
import type { PlatformId, PostType } from '@/types/global.types';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

function formatSupportedTypes(types: PostType[]): string {
  const labels = types.map(
    (type) => POST_TYPES.find((t) => t.id === type)?.label ?? type,
  );
  if (labels.length <= 1) return labels[0] ?? '';
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(', ')}, and ${labels[labels.length - 1]}`;
}

interface PlatformSelectorProps {
  postType: PostType;
  selected: PlatformId[];
  connectedPlatforms: PlatformId[];
  onToggle: (platformId: PlatformId) => void;
  error?: string;
}

export default function PlatformSelector({
  postType,
  selected,
  connectedPlatforms,
  onToggle,
  error,
}: PlatformSelectorProps) {
  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: spacing.sm,
        }}
      >
        <EditorialText variant="label">Channels</EditorialText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Manage connections"
          onPress={() => router.push('/(tabs)/connections' as const)}
          hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }}
          style={({ pressed }) => ({
            paddingVertical: 2,
            justifyContent: 'center',
            opacity: pressed ? 0.65 : 1,
          })}
        >
          <EditorialText variant="label" color={colors.accent}>
            Manage connections
          </EditorialText>
        </Pressable>
      </View>

      <View
        style={{
          borderTopWidth: layout.borderWidth,
          borderTopColor: colors.borderHairline,
        }}
      >
        {PLATFORMS.map((platform) => {
          const isConnected = connectedPlatforms.includes(platform.id);
          const isSupported = platform.supportedTypes.includes(postType);
          const isSelected = selected.includes(platform.id);
          const canSelect = isConnected && isSupported;

          const noteSuffix = platform.publishNote
            ? ` · ${platform.publishNote}`
            : '';

          const statusLine = !isSupported
            ? `${formatSupportedTypes(platform.supportedTypes)} only`
            : !isConnected
              ? 'Not connected · Tap to link'
              : isSelected
                ? `Selected · Max ${platform.charLimit.toLocaleString()} chars${noteSuffix}`
                : `Ready · Max ${platform.charLimit.toLocaleString()} chars${noteSuffix}`;

          return (
            <View key={platform.id}>
              <Pressable
                accessibilityRole={canSelect ? 'checkbox' : 'button'}
                accessibilityLabel={platform.name}
                accessibilityState={{
                  checked: canSelect ? isSelected : undefined,
                  disabled: !isSupported,
                }}
                disabled={!isSupported}
                onPress={() => {
                  if (canSelect) {
                    onToggle(platform.id);
                  } else if (!isConnected) {
                    router.push('/(tabs)/connections' as const);
                  }
                }}
                style={({ pressed }) => ({
                  minHeight: 58,
                  paddingVertical: spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                  backgroundColor:
                    pressed && isSupported ? colors.bgSubtle : colors.bgPrimary,
                  opacity: isSupported ? 1 : 0.55,
                })}
              >
                <View
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                  }}
                >
                  <PlatformIcon
                    platformId={platform.id}
                    variant="badge"
                    boxSize={36}
                  />
                  <View style={{ flex: 1 }}>
                    <EditorialText variant="bodyMedium" numberOfLines={1}>
                      {platform.name}
                    </EditorialText>
                    <EditorialText
                      variant="meta"
                      numberOfLines={1}
                      color={
                        !isSupported
                          ? colors.inkMuted
                          : !isConnected
                            ? colors.accent
                            : isSelected
                              ? colors.inkPrimary
                              : colors.inkMuted
                      }
                    >
                      {statusLine}
                    </EditorialText>
                  </View>
                </View>

                {!isSupported ? null : !isConnected ? (
                  <EditorialText variant="label" color={colors.accent}>
                    Connect
                  </EditorialText>
                ) : (
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: radius.sharp,
                      borderWidth: layout.borderWidth,
                      borderColor: isSelected
                        ? colors.accent
                        : colors.borderStrong,
                      backgroundColor: isSelected
                        ? colors.accent
                        : colors.bgPrimary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {isSelected ? (
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={colors.onAccent}
                      />
                    ) : null}
                  </View>
                )}
              </Pressable>
              <HairlineDivider />
            </View>
          );
        })}
      </View>

      {error ? (
        <EditorialText
          variant="meta"
          color={colors.accent}
          accessibilityLiveRegion="polite"
          style={{ marginTop: spacing.sm }}
        >
          {error}
        </EditorialText>
      ) : null}

      {connectedPlatforms.length === 0 ? (
        <EditorialNotice
          tone="info"
          message="No channels are linked yet. Connect at least one account to publish."
          action={
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(tabs)/connections' as const)}
              hitSlop={{ top: 14, bottom: 14, left: 10, right: 10 }}
              style={({ pressed }) => ({
                paddingVertical: 2,
                justifyContent: 'center',
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <EditorialText variant="label" color={colors.accent}>
                Go to Connections
              </EditorialText>
            </Pressable>
          }
          style={{ marginTop: spacing.md }}
        />
      ) : null}
    </View>
  );
}
