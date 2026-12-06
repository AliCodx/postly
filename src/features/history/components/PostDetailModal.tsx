import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';
import EditorialText from '@/components/ui/EditorialText';
import HairlineDivider from '@/components/ui/HairlineDivider';
import PlatformIcon from '@/components/ui/PlatformIcon';
import { getPlatformById, POST_TYPES } from '@/constants/platforms';
import type { PublishedPost } from '@/features/posts/types/post.types';
import { colors, layout, radius, spacing } from '@/theme/tokens';
import type { PublishStatus } from '@/types/global.types';
import { getFriendlyErrorMessage } from '@/utils/error-messages';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface PostDetailModalProps {
  post: PublishedPost | null;
  visible: boolean;
  onClose: () => void;
  onDelete?: (id: string) => Promise<void>;
  onRetry?: (postId: string, targetIds: string[]) => Promise<void>;
}

function getStatusDetails(status: PublishStatus) {
  switch (status) {
    case 'published':
      return { label: 'Published', color: colors.inkPrimary };
    case 'processing':
      return { label: 'Processing', color: colors.inkMuted };
    case 'pending':
      return { label: 'Pending', color: colors.inkMuted };
    case 'failed':
      return { label: 'Failed', color: colors.accent };
  }
}

function formatHeaderMeta(post: PublishedPost): string {
  const typeMeta = POST_TYPES.find((t) => t.id === post.type);
  const d = new Date(post.createdAt);
  if (Number.isNaN(d.getTime())) {
    return typeMeta?.shortLabel ?? post.type;
  }
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${typeMeta?.shortLabel ?? post.type} · ${datePart} · ${hh}:${mm}`;
}

export default function PostDetailModal({
  post,
  visible,
  onClose,
  onDelete,
  onRetry,
}: PostDetailModalProps) {
  const [retrying, setRetrying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [actionError, setActionError] = useState<string | undefined>();
  const insets = useSafeAreaInsets();

  if (!post) return null;

  const isDraft = post.platforms.length === 0;
  const composeActionLabel = isDraft ? 'Open in Compose' : 'Duplicate';

  const failedTargetIds = post.platforms
    .filter((pp) => pp.status === 'failed' && typeof pp.id === 'string')
    .map((pp) => pp.id as string);

  const handleClose = () => {
    setConfirmingDelete(false);
    setActionError(undefined);
    onClose();
  };

  const handleDuplicate = () => {
    const nextParams = {
      type: post.type,
      caption: post.caption,
      from: String(Date.now()),
    };
    handleClose();
    router.push({
      pathname: '/(tabs)',
      params: nextParams,
    } as never);
  };

  const handleDeleteConfirmed = async () => {
    if (!onDelete) return;
    setActionError(undefined);
    setDeleting(true);
    try {
      await onDelete(post.id);
      handleClose();
    } catch (e) {
      setActionError(
        getFriendlyErrorMessage(e, 'Could not delete this post. Try again.'),
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleRetryFailed = async () => {
    if (!onRetry || failedTargetIds.length === 0) return;
    setActionError(undefined);
    setRetrying(true);
    try {
      await onRetry(post.id, failedTargetIds);
    } catch (e) {
      setActionError(
        getFriendlyErrorMessage(
          e,
          'Could not retry the failed channels. Try again.',
        ),
      );
    } finally {
      setRetrying(false);
    }
  };

  const handleOpenExternal = (url: string) => {
    setActionError(undefined);
    void Linking.openURL(url).catch(() => {
      setActionError(`Could not open external link: ${url}`);
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleClose}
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
          accessibilityLabel="Close details"
          onPress={handleClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: '86%',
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
            <EditorialText variant="mono" color={colors.inkPrimary}>
              {formatHeaderMeta(post)}
            </EditorialText>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close details"
              onPress={handleClose}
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

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: spacing.screen,
              paddingTop: spacing.base,
              paddingBottom: spacing.lg,
            }}
          >
            {actionError ? (
              <EditorialNotice
                tone="error"
                message={actionError}
                onDismiss={() => setActionError(undefined)}
                style={{ marginBottom: spacing.base }}
              />
            ) : null}

            {/* Sharp-edged media preview */}
            {post.mediaUri ? (
              <View
                style={{
                  marginBottom: spacing.base,
                  borderRadius: radius.sharp,
                  borderWidth: layout.borderWidth,
                  borderColor: colors.borderHairline,
                  overflow: 'hidden',
                  backgroundColor: colors.inkPrimary,
                }}
              >
                <Image
                  source={{ uri: post.mediaUri }}
                  style={{ width: '100%', height: 220 }}
                  contentFit="cover"
                />
              </View>
            ) : null}

            {/* Caption */}
            <View style={{ marginBottom: spacing.lg }}>
              <EditorialText variant="label" style={{ marginBottom: spacing.sm }}>
                Caption
              </EditorialText>
              <HairlineDivider style={{ marginBottom: spacing.md }} />
              <EditorialText variant="body">{post.caption}</EditorialText>
              <HairlineDivider style={{ marginTop: spacing.md }} />
            </View>

            {/* Channel breakdown */}
            <View>
              <EditorialText variant="label" style={{ marginBottom: spacing.sm }}>
                Channel status
              </EditorialText>

              {post.platforms.length === 0 ? (
                <View
                  style={{
                    borderTopWidth: layout.borderWidth,
                    borderBottomWidth: layout.borderWidth,
                    borderColor: colors.borderHairline,
                    paddingVertical: spacing.base,
                  }}
                >
                  <EditorialText variant="secondary">
                    Saved as a draft. No channels have been targeted yet.
                  </EditorialText>
                </View>
              ) : (
                <View
                  style={{
                    borderTopWidth: layout.borderWidth,
                    borderTopColor: colors.borderHairline,
                  }}
                >
                  {post.platforms.map((pp) => {
                    const platform = getPlatformById(pp.platformId);
                    const statusInfo = getStatusDetails(pp.status);
                    if (!platform) return null;

                    return (
                      <View key={pp.id ?? pp.platformId}>
                        <View style={{ paddingVertical: spacing.md }}>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: spacing.md,
                            }}
                          >
                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: spacing.md,
                                flex: 1,
                              }}
                            >
                              <PlatformIcon
                                platformId={pp.platformId}
                                variant="badge"
                                boxSize={32}
                              />
                              <EditorialText variant="bodyMedium">
                                {platform.name}
                              </EditorialText>
                            </View>

                            <View
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: spacing.xs,
                              }}
                            >
                              {pp.status === 'processing' ? (
                                <ActivityIndicator
                                  size="small"
                                  color={colors.inkMuted}
                                />
                              ) : null}
                              <EditorialText
                                variant="mono"
                                color={statusInfo.color}
                              >
                                {statusInfo.label}
                              </EditorialText>
                            </View>
                          </View>

                          {pp.status === 'failed' && pp.error ? (
                            <EditorialText
                              variant="meta"
                              color={colors.accent}
                              style={{ marginTop: spacing.sm }}
                            >
                              {pp.error}
                            </EditorialText>
                          ) : null}

                          {pp.externalUrl ? (
                            <Pressable
                              accessibilityRole="button"
                              onPress={() => handleOpenExternal(pp.externalUrl!)}
                              style={({ pressed }) => ({
                                alignSelf: 'flex-start',
                                minHeight: layout.touchMin,
                                justifyContent: 'center',
                                marginTop: spacing.xs,
                                marginBottom: -spacing.xs,
                                opacity: pressed ? 0.65 : 1,
                              })}
                            >
                              <EditorialText variant="label" color={colors.accent}>
                                Open post
                              </EditorialText>
                            </Pressable>
                          ) : null}
                        </View>
                        <HairlineDivider />
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View
            style={{
              borderTopWidth: layout.borderWidth,
              borderTopColor: colors.borderHairline,
              paddingHorizontal: spacing.screen,
              paddingTop: spacing.md,
              gap: spacing.sm,
            }}
          >
            {confirmingDelete ? (
              <View
                style={{
                  padding: spacing.md,
                  backgroundColor: colors.bgSubtle,
                  borderWidth: layout.borderWidth,
                  borderColor: colors.borderStrong,
                  borderRadius: radius.sharp,
                  gap: spacing.md,
                }}
              >
                <EditorialText variant="secondary">
                  Delete this post record and its uploaded media from your Postly history? Posts already live on social platforms remain unaffected.
                </EditorialText>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <EditorialOutlineButton
                    title="Cancel"
                    disabled={deleting}
                    onPress={() => setConfirmingDelete(false)}
                    style={{ flex: 1 }}
                  />
                  <EditorialPrimaryButton
                    title="Delete record"
                    loading={deleting}
                    onPress={() => void handleDeleteConfirmed()}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ) : onRetry && failedTargetIds.length > 0 && onDelete ? (
              <>
                <EditorialPrimaryButton
                  title="Retry failed"
                  loading={retrying}
                  onPress={() => void handleRetryFailed()}
                />
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <EditorialOutlineButton
                    title="Delete"
                    tone="accent"
                    onPress={() => setConfirmingDelete(true)}
                    style={{ flex: 1 }}
                  />
                  <EditorialOutlineButton
                    title={composeActionLabel}
                    onPress={handleDuplicate}
                    style={{ flex: 1 }}
                  />
                </View>
              </>
            ) : (
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                {onDelete ? (
                  <EditorialOutlineButton
                    title="Delete"
                    tone="accent"
                    onPress={() => setConfirmingDelete(true)}
                  />
                ) : null}

                {onRetry && failedTargetIds.length > 0 ? (
                  <EditorialOutlineButton
                    title="Retry failed"
                    loading={retrying}
                    onPress={() => void handleRetryFailed()}
                  />
                ) : null}

                <EditorialPrimaryButton
                  title={composeActionLabel}
                  onPress={handleDuplicate}
                  style={{ flex: 1 }}
                />
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
