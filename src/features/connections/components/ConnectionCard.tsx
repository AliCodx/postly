import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';
import EditorialText from '@/components/ui/EditorialText';
import HairlineDivider from '@/components/ui/HairlineDivider';
import PlatformIcon from '@/components/ui/PlatformIcon';
import type { PlatformMeta } from '@/constants/platforms';
import type { PlatformConnection } from '@/features/connections/types/connection.types';
import { colors, layout, radius, spacing } from '@/theme/tokens';
import { getFriendlyErrorMessage } from '@/utils/error-messages';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PLATFORM_FORMAT_LABELS: Record<string, string> = {
  image: 'Image',
  short: 'Reels',
  video: 'Video',
};

interface ConnectionCardProps {
  platform: PlatformMeta;
  connection?: PlatformConnection;
  isConnecting?: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onSelectFacebookPage?: (pageId: string) => Promise<void> | void;
  errorMessage?: string | null;
  onDismissError?: () => void;
}

export default function ConnectionCard({
  platform,
  connection,
  isConnecting = false,
  onConnect,
  onDisconnect,
  onSelectFacebookPage,
  errorMessage,
  onDismissError,
}: ConnectionCardProps) {
  const insets = useSafeAreaInsets();
  const [pageModalVisible, setPageModalVisible] = useState(false);
  const [switchingPageId, setSwitchingPageId] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | undefined>();
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);

  const isActive = connection?.status === 'active';
  const isExpired = connection?.status === 'expired';
  const hasConnection = Boolean(connection && (isActive || isExpired));
  const pages = connection?.metadata?.pages ?? [];
  const canSwitchPage =
    platform.id === 'facebook' &&
    isActive &&
    pages.length > 1 &&
    Boolean(onSelectFacebookPage);

  const handleConfirmDisconnect = () => {
    setConfirmingDisconnect(false);
    onDisconnect();
  };

  const openPageModal = () => {
    setPageError(undefined);
    setPageModalVisible(true);
  };

  const closePageModal = () => {
    setPageError(undefined);
    setPageModalVisible(false);
  };

  const handleChoosePage = async (pageId: string) => {
    if (!onSelectFacebookPage) return;
    setPageError(undefined);
    setSwitchingPageId(pageId);
    try {
      await onSelectFacebookPage(pageId);
      closePageModal();
    } catch (e) {
      setPageError(
        getFriendlyErrorMessage(
          e,
          'Could not switch Facebook Page. Try again.',
        ),
      );
      onDismissError?.();
    } finally {
      setSwitchingPageId(null);
    }
  };

  const supportedFormats = platform.supportedTypes
    .map((t) => PLATFORM_FORMAT_LABELS[t] ?? t)
    .join(' · ');

  const subtitleLine = isActive
    ? `${connection?.accountName || platform.name} · Connected`
    : isExpired
      ? `${connection?.accountName || platform.name} · Expired`
      : supportedFormats;

  const showInlineActionRow = !isConnecting && (canSwitchPage || isExpired);

  return (
    <>
      <View
        style={{
          paddingHorizontal: spacing.screen,
          paddingVertical: 14,
          minHeight: 68,
          backgroundColor: colors.bgPrimary,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
          }}
        >
          {/* Left: sharp square dark-ink PlatformIcon + optional square avatar */}
          <View style={{ position: 'relative' }}>
            <PlatformIcon
              platformId={platform.id}
              variant="badge"
              boxSize={40}
            />
            {hasConnection && connection?.avatarUrl ? (
              <Image
                source={{ uri: connection.avatarUrl }}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: radius.sharp,
                  position: 'absolute',
                  right: 0,
                  bottom: 0,
                  borderWidth: layout.borderWidth,
                  borderColor: colors.bgPrimary,
                }}
                contentFit="cover"
              />
            ) : null}
          </View>

          {/* Center: name + concise 1-line unboxed metadata */}
          <View style={{ flex: 1 }}>
            <EditorialText variant="title" numberOfLines={1}>
              {platform.name}
            </EditorialText>
            <EditorialText
              variant="meta"
              numberOfLines={1}
              color={isExpired ? colors.accent : colors.inkMuted}
              style={{ marginTop: 2 }}
            >
              {subtitleLine}
            </EditorialText>
          </View>

          {/* Right: single 48dp action button when no inline 2-button row is shown */}
          {isConnecting ? (
            <View
              style={{
                minWidth: 84,
                minHeight: layout.touchMin,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ActivityIndicator size="small" color={colors.accent} />
            </View>
          ) : !showInlineActionRow ? (
            isActive ? (
              <EditorialOutlineButton
                title="Disconnect"
                size="md"
                onPress={() => setConfirmingDisconnect((prev) => !prev)}
                style={{ paddingHorizontal: spacing.base }}
              />
            ) : (
              <EditorialOutlineButton
                title="Connect"
                size="md"
                onPress={onConnect}
                style={{ paddingHorizontal: spacing.base }}
              />
            )
          ) : null}
        </View>

        {showInlineActionRow ? (
          <View
            style={{
              flexDirection: 'row',
              gap: spacing.sm,
              marginTop: spacing.md,
            }}
          >
            {canSwitchPage ? (
              <>
                <EditorialOutlineButton
                  title="Switch page"
                  size="md"
                  onPress={openPageModal}
                  style={{ flex: 1 }}
                />
                <EditorialOutlineButton
                  title="Disconnect"
                  size="md"
                  onPress={() => setConfirmingDisconnect((prev) => !prev)}
                  style={{ flex: 1 }}
                />
              </>
            ) : (
              <>
                <EditorialPrimaryButton
                  title="Reconnect"
                  size="md"
                  onPress={onConnect}
                  style={{ flex: 1 }}
                />
                <EditorialOutlineButton
                  title="Disconnect"
                  size="md"
                  onPress={() => setConfirmingDisconnect((prev) => !prev)}
                  style={{ flex: 1 }}
                />
              </>
            )}
          </View>
        ) : null}

        {/* Inline cross-platform Disconnect confirmation strip */}
        {confirmingDisconnect ? (
          <View
            style={{
              marginTop: spacing.md,
              padding: spacing.md,
              backgroundColor: colors.bgSubtle,
              borderWidth: layout.borderWidth,
              borderColor: colors.borderStrong,
              borderRadius: radius.sharp,
              gap: spacing.md,
            }}
          >
            <EditorialText variant="secondary">
              {`Disconnect ${connection?.accountName || platform.name} from Postly?`}
            </EditorialText>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <EditorialOutlineButton
                title="Cancel"
                onPress={() => setConfirmingDisconnect(false)}
                style={{ flex: 1 }}
              />
              <EditorialPrimaryButton
                title="Disconnect"
                onPress={handleConfirmDisconnect}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : null}

        {errorMessage ? (
          <EditorialNotice
            tone="error"
            title={`Could not connect ${platform.name}`}
            message={errorMessage}
            onDismiss={onDismissError}
            style={{ marginTop: spacing.md }}
          />
        ) : null}
      </View>

      <HairlineDivider />

      {/* Facebook Page Picker Flat Sheet */}
      {canSwitchPage ? (
        <Modal
          visible={pageModalVisible}
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          animationType="slide"
          onRequestClose={closePageModal}
        >
          <View
            style={{
              flex: 1,
              justifyContent: 'flex-end',
              backgroundColor: colors.overlay,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close page selector"
              onPress={closePageModal}
              style={StyleSheet.absoluteFill}
            />
            <View
              accessibilityViewIsModal
              style={{
                maxHeight: '75%',
                backgroundColor: colors.bgPrimary,
                borderTopWidth: layout.borderWidth,
                borderTopColor: colors.borderStrong,
                borderRadius: radius.none,
                paddingBottom: Math.max(insets.bottom, 16) + spacing.sm,
              }}
            >
              {/* Sheet Header */}
              <View
                style={{
                  height: layout.topBarHeight,
                  paddingHorizontal: spacing.screen,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottomWidth: layout.borderWidth,
                  borderBottomColor: colors.borderHairline,
                }}
              >
                <EditorialText variant="title">
                  Select Facebook page
                </EditorialText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close page selector"
                  onPress={closePageModal}
                  style={({ pressed }) => ({
                    minWidth: layout.touchMin,
                    minHeight: layout.touchMin,
                    marginRight: -spacing.md,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <Ionicons name="close" size={20} color={colors.inkPrimary} />
                </Pressable>
              </View>

              <View
                style={{
                  paddingHorizontal: spacing.screen,
                  paddingVertical: spacing.md,
                }}
              >
                <EditorialText variant="secondary">
                  Choose which Page Postly publishes to when Facebook is selected.
                </EditorialText>
              </View>

              {pageError ? (
                <View
                  style={{
                    paddingHorizontal: spacing.screen,
                    paddingBottom: spacing.md,
                  }}
                >
                  <EditorialNotice
                    tone="error"
                    message={pageError}
                    onDismiss={() => setPageError(undefined)}
                  />
                </View>
              ) : null}

              <HairlineDivider />

              <ScrollView showsVerticalScrollIndicator={false}>
                {pages.map((page) => {
                  const isCurrent = page.id === connection?.accountId;
                  const isSwitching = switchingPageId === page.id;

                  return (
                    <View key={page.id}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={page.name}
                        accessibilityState={{ selected: isCurrent }}
                        disabled={isCurrent || switchingPageId !== null}
                        onPress={() => void handleChoosePage(page.id)}
                        style={({ pressed }) => ({
                          minHeight: 56,
                          paddingHorizontal: spacing.screen,
                          paddingVertical: spacing.md,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: spacing.md,
                          backgroundColor: isCurrent
                            ? colors.bgSubtle
                            : pressed
                              ? colors.bgSubtle
                              : colors.bgPrimary,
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
                          {page.pictureUrl ? (
                            <Image
                              source={{ uri: page.pictureUrl }}
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: radius.sharp,
                                borderWidth: layout.borderWidth,
                                borderColor: colors.borderHairline,
                              }}
                              contentFit="cover"
                            />
                          ) : (
                            <PlatformIcon
                              platformId="facebook"
                              variant="badge"
                              boxSize={32}
                            />
                          )}
                          <EditorialText
                            variant="bodyMedium"
                            numberOfLines={1}
                            style={{ flex: 1 }}
                          >
                            {page.name}
                          </EditorialText>
                        </View>

                        {isSwitching ? (
                          <ActivityIndicator size="small" color={colors.accent} />
                        ) : isCurrent ? (
                          <EditorialText variant="mono" color={colors.accent}>
                            Active
                          </EditorialText>
                        ) : null}
                      </Pressable>
                      <HairlineDivider />
                    </View>
                  );
                })}
              </ScrollView>

              <View
                style={{
                  paddingHorizontal: spacing.screen,
                  paddingTop: spacing.base,
                }}
              >
                <EditorialOutlineButton
                  title="Close"
                  onPress={closePageModal}
                />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}
