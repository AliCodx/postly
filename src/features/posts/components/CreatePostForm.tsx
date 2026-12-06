import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';
import EditorialText from '@/components/ui/EditorialText';
import EditorialTopBar from '@/components/ui/EditorialTopBar';
import HairlineDivider from '@/components/ui/HairlineDivider';
import { getPlatformById, POST_TYPES } from '@/constants/platforms';
import { useConnections } from '@/features/connections/hooks/useConnections';
import PlatformSelector from '@/features/posts/components/PlatformSelector';
import PostPreview from '@/features/posts/components/PostPreview';
import PostTypeSelector from '@/features/posts/components/PostTypeSelector';
import { useCreatePost } from '@/features/posts/hooks/useCreatePost';
import postService from '@/features/posts/services/post-service';
import { colors, fonts, layout, radius, spacing } from '@/theme/tokens';
import type { PlatformId, PostType } from '@/types/global.types';
import { getEffectiveCharLimit } from '@/utils/editorial-helpers';
import { getFriendlyErrorMessage } from '@/utils/error-messages';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

const FORMAT_HASHTAGS: Record<PostType, string[]> = {
  image: ['#photo', '#creator', '#postly'],
  short: ['#shorts', '#reels', '#creator', '#postly'],
  video: ['#video', '#creator', '#postly'],
};

function joinNamesWithAnd(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

export default function CreatePostForm() {
  const params = useLocalSearchParams<{
    type?: string;
    caption?: string;
    from?: string;
  }>();

  const {
    postType,
    changePostType,
    caption,
    setCaption,
    selectedPlatforms,
    togglePlatform,
    mediaUri,
    mediaMime,
    mediaSize,
    setMedia,
    isPublishing,
    error,
    clearError,
    loadFromPost,
    publish,
    resetForm,
  } = useCreatePost();

  const { connections } = useConnections();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [pickingMedia, setPickingMedia] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [captionFocused, setCaptionFocused] = useState(false);
  const [submitMode, setSubmitMode] = useState<'publish' | 'draft' | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | undefined>();
  const [consumedKey, setConsumedKey] = useState<string | null>(null);
  const [pendingPrefill, setPendingPrefill] = useState<{
    type: PostType;
    caption: string;
  } | null>(null);

  const connectedPlatformIds = connections
    .filter((c) => c.status === 'active')
    .map((c) => c.platformId as PlatformId);

  const minCharLimit = useMemo(
    () => getEffectiveCharLimit(selectedPlatforms),
    [selectedPlatforms],
  );

  const isOverLimit = caption.length > minCharLimit;
  const hasContent = Boolean(
    caption.trim() || mediaUri || selectedPlatforms.length > 0,
  );

  const prefillKey = typeof params.from === 'string' ? params.from : null;
  const validParamType = POST_TYPES.find((t) => t.id === params.type)?.id;
  if (prefillKey && prefillKey !== consumedKey && validParamType) {
    setConsumedKey(prefillKey);
    const nextPrefill = {
      type: validParamType,
      caption: typeof params.caption === 'string' ? params.caption : '',
    };
    if (hasContent) {
      setPendingPrefill(nextPrefill);
    } else {
      loadFromPost(nextPrefill);
      setSubmitMode(null);
      setSuccessMessage(null);
      setLocalError(undefined);
      setConfirmingDiscard(false);
      setInfoNotice(
        'Caption and format copied. Attach media and choose channels to publish.',
      );
    }
  }

  const captionError = isOverLimit
    ? `Caption exceeds the ${minCharLimit.toLocaleString()}-character limit for your selected channels.`
    : submitMode && !caption.trim()
      ? submitMode === 'publish'
        ? 'Enter a caption before publishing.'
        : 'Enter a caption before saving a draft.'
      : undefined;

  const mediaError =
    submitMode && !mediaUri
      ? submitMode === 'publish'
        ? 'Attach a photo or video before publishing.'
        : 'Attach a photo or video before saving a draft.'
      : undefined;

  const platformError =
    submitMode === 'publish' && selectedPlatforms.length === 0
      ? 'Select at least one connected channel.'
      : undefined;

  const captionTokens = useMemo(
    () => caption.toLowerCase().split(/\s+/).filter(Boolean),
    [caption],
  );

  const presetTags = FORMAT_HASHTAGS[postType];

  const handleAddHashtag = (tag: string) => {
    if (captionTokens.includes(tag.toLowerCase())) return;
    setCaption((prev) => {
      const existing = prev.toLowerCase().split(/\s+/).filter(Boolean);
      if (existing.includes(tag.toLowerCase())) return prev;
      const trimmed = prev.trim();
      return trimmed ? `${trimmed} ${tag}` : tag;
    });
  };

  const handleFormatChange = (next: PostType) => {
    const { removedPlatforms, clearedMedia } = changePostType(next);
    if (removedPlatforms.length === 0 && !clearedMedia) {
      return;
    }

    const label = POST_TYPES.find((t) => t.id === next)?.label ?? next;
    const parts = [`Switched to ${label}.`];
    if (removedPlatforms.length > 0) {
      const names = joinNamesWithAnd(
        removedPlatforms.map((id) => getPlatformById(id)?.name ?? id),
      );
      parts.push(`Removed ${names} (not available for ${label} posts).`);
    }
    if (clearedMedia) {
      parts.push("Attached media was removed because it doesn't match this format.");
    }
    setInfoNotice(parts.join(' '));
  };

  const handlePickMedia = async () => {
    try {
      setPickingMedia(true);
      setLocalError(undefined);
      const isVideo = postType === 'video' || postType === 'short';

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: isVideo ? ['videos'] : ['images'],
        allowsEditing: true,
        aspect: postType === 'short' ? [9, 16] : [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setMedia(
          asset.uri,
          asset.mimeType ?? undefined,
          asset.fileSize ?? undefined,
        );
      }
    } catch (e) {
      console.error('Error picking media:', e);
      setLocalError('Failed to open media library. Please try again.');
    } finally {
      setPickingMedia(false);
    }
  };

  const handlePublish = async () => {
    setSubmitMode('publish');
    setSuccessMessage(null);
    setLocalError(undefined);
    setConfirmingDiscard(false);

    if (isOverLimit) {
      return;
    }

    const ok = await publish();
    if (ok) {
      setSubmitMode(null);
      setInfoNotice(null);
      setSuccessMessage('Post queued and publishing to your selected channels.');
    }
  };

  const handleSaveDraft = async () => {
    setSubmitMode('draft');
    setLocalError(undefined);
    setSuccessMessage(null);
    setConfirmingDiscard(false);

    if (!caption.trim() || !mediaUri) {
      return;
    }

    setSavingDraft(true);
    try {
      await postService.createPost(
        {
          type: postType,
          caption: caption.trim(),
          platforms: selectedPlatforms,
          mediaUri,
          mediaMime,
          mediaSize,
        },
        { publishNow: false },
      );
      resetForm();
      setSubmitMode(null);
      setInfoNotice(null);
      setSuccessMessage('Saved as a draft in your history.');
    } catch (e) {
      console.error(e);
      setLocalError(
        getFriendlyErrorMessage(e, 'Could not save your draft. Try again.'),
      );
    } finally {
      setSavingDraft(false);
    }
  };

  const handleClear = () => {
    resetForm();
    setSubmitMode(null);
    setConfirmingDiscard(false);
    setLocalError(undefined);
    setSuccessMessage(null);
    setInfoNotice(null);
  };

  const handleRequestDiscard = () => {
    setConfirmingDiscard(true);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const handleApplyPendingPrefill = () => {
    if (!pendingPrefill) return;
    loadFromPost(pendingPrefill);
    setSubmitMode(null);
    setConfirmingDiscard(false);
    setLocalError(undefined);
    setSuccessMessage(null);
    setInfoNotice(
      'Caption and format copied. Attach media and choose channels to publish.',
    );
    setPendingPrefill(null);
  };

  const bannerError = localError || error;
  const showBannerError =
    Boolean(localError) ||
    Boolean(error && !captionError && !mediaError && !platformError);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPrimary }}>
      <EditorialTopBar
        borderVariant="strong"
        left={
          hasContent ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel draft"
              onPress={handleRequestDiscard}
              disabled={isPublishing || savingDraft}
              style={({ pressed }) => ({
                minHeight: layout.touchMin,
                justifyContent: 'center',
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <EditorialText variant="label" color={colors.inkMuted}>
                Cancel
              </EditorialText>
            </Pressable>
          ) : (
            <EditorialText
              variant="h2"
              style={{ fontFamily: fonts.headingBold, letterSpacing: -0.3 }}
            >
              Postly
            </EditorialText>
          )
        }
        center={
          <EditorialText accessibilityRole="header" variant="title">
            New post
          </EditorialText>
        }
        right={
          <EditorialPrimaryButton
            title="Publish"
            size="compact"
            loading={isPublishing}
            disabled={savingDraft}
            onPress={() => void handlePublish()}
          />
        }
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.base,
            paddingBottom: spacing.xl,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {confirmingDiscard && hasContent ? (
            <View
              style={{
                backgroundColor: colors.bgSubtle,
                borderWidth: layout.borderWidth,
                borderColor: colors.borderStrong,
                borderRadius: radius.sharp,
                padding: spacing.md,
                gap: spacing.md,
                marginBottom: spacing.base,
              }}
            >
              <EditorialText variant="secondary">
                Discard this post? Your caption, media, and channel picks will be cleared.
              </EditorialText>
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <EditorialOutlineButton
                  title="Keep editing"
                  onPress={() => setConfirmingDiscard(false)}
                  style={{ flex: 1 }}
                />
                <EditorialPrimaryButton
                  title="Discard"
                  onPress={handleClear}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          ) : null}

          {pendingPrefill ? (
            <EditorialNotice
              tone="info"
              message="You have an unsaved post. Replace it with the copied caption?"
              onDismiss={() => setPendingPrefill(null)}
              action={
                <Pressable
                  accessibilityRole="button"
                  onPress={handleApplyPendingPrefill}
                  style={({ pressed }) => ({
                    minHeight: layout.touchMin,
                    justifyContent: 'center',
                    alignSelf: 'flex-start',
                    opacity: pressed ? 0.65 : 1,
                  })}
                >
                  <EditorialText variant="label" color={colors.accent}>
                    Replace
                  </EditorialText>
                </Pressable>
              }
              style={{ marginBottom: spacing.base }}
            />
          ) : null}

          {successMessage ? (
            <EditorialNotice
              tone="success"
              message={successMessage}
              onDismiss={() => setSuccessMessage(null)}
              action={
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/(tabs)/history' as const)}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
                  style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
                >
                  <EditorialText variant="label" color={colors.accent}>
                    View in History
                  </EditorialText>
                </Pressable>
              }
              style={{ marginBottom: spacing.base }}
            />
          ) : null}

          {infoNotice ? (
            <EditorialNotice
              tone="info"
              message={infoNotice}
              onDismiss={() => setInfoNotice(null)}
              style={{ marginBottom: spacing.base }}
            />
          ) : null}

          {showBannerError && bannerError ? (
            <EditorialNotice
              tone="error"
              message={bannerError}
              onDismiss={() => {
                setLocalError(undefined);
                clearError();
              }}
              style={{ marginBottom: spacing.base }}
            />
          ) : null}

          {/* Post format */}
          <PostTypeSelector selected={postType} onSelect={handleFormatChange} />

          <HairlineDivider style={{ marginBottom: spacing.base }} />

          {/* Caption composer */}
          <View style={{ marginBottom: spacing.base }}>
            <EditorialText variant="label" style={{ marginBottom: spacing.sm }}>
              Caption
            </EditorialText>
            <TextInput
              accessibilityLabel="Post caption"
              value={caption}
              onChangeText={(text) => {
                setCaption(text);
                if (successMessage) setSuccessMessage(null);
              }}
              onFocus={() => setCaptionFocused(true)}
              onBlur={() => setCaptionFocused(false)}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
              placeholder={
                postType === 'short'
                  ? 'Write a concise hook and tags for your short...'
                  : 'Write what you want to share across your channels...'
              }
              placeholderTextColor={colors.inkFaint}
              selectionColor={colors.accent}
              underlineColorAndroid="transparent"
              style={{
                minHeight: 132,
                borderRadius: radius.sharp,
                borderWidth: layout.borderWidth,
                borderColor: captionError
                  ? colors.accent
                  : captionFocused
                    ? colors.inkPrimary
                    : colors.borderHairline,
                backgroundColor: colors.bgSubtle,
                paddingHorizontal: spacing.base,
                paddingVertical: spacing.md,
                fontFamily: fonts.bodyRegular,
                fontSize: 16,
                lineHeight: 24,
                color: colors.inkPrimary,
                ...(Platform.OS === 'android' ? { includeFontPadding: false } : {}),
                ...(Platform.OS === 'web' ? ({ outlineWidth: 0 } as object) : {}),
              }}
            />

            {captionError ? (
              <EditorialText
                variant="meta"
                color={colors.accent}
                accessibilityLiveRegion="polite"
                style={{ marginTop: spacing.xs }}
              >
                {captionError}
              </EditorialText>
            ) : null}

            {/* Non-clipping editorial quick tags */}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: spacing.md,
                marginTop: spacing.xs,
              }}
            >
              <EditorialText variant="meta" color={colors.inkMuted}>
                Quick tags:
              </EditorialText>
              {presetTags.map((tag) => {
                const isAdded = captionTokens.includes(tag.toLowerCase());
                return (
                  <Pressable
                    key={tag}
                    accessibilityRole="button"
                    accessibilityLabel={isAdded ? `${tag} added` : `Add ${tag}`}
                    accessibilityState={{ disabled: isAdded }}
                    disabled={isAdded}
                    onPress={() => handleAddHashtag(tag)}
                    style={({ pressed }) => ({
                      minHeight: layout.touchMin,
                      justifyContent: 'center',
                      opacity: pressed && !isAdded ? 0.55 : 1,
                    })}
                  >
                    <EditorialText
                      variant="label"
                      color={isAdded ? colors.inkMuted : colors.inkPrimary}
                    >
                      {tag}
                    </EditorialText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <HairlineDivider style={{ marginBottom: spacing.base }} />

          {/* Media attachment */}
          <View style={{ marginBottom: spacing.base }}>
            <EditorialText variant="label" style={{ marginBottom: spacing.sm }}>
              {postType === 'image'
                ? 'Photo attachment'
                : postType === 'short'
                  ? 'Short video attachment'
                  : 'Video attachment'}
            </EditorialText>

            {mediaUri ? (
              <View
                style={{
                  borderWidth: layout.borderWidth,
                  borderColor: colors.borderHairline,
                  borderRadius: radius.sharp,
                  backgroundColor: colors.bgSubtle,
                  overflow: 'hidden',
                }}
              >
                <Image
                  source={{ uri: mediaUri }}
                  style={{ width: '100%', height: 200 }}
                  contentFit="cover"
                />
                <HairlineDivider />
                <View style={{ flexDirection: 'row' }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Replace media"
                    onPress={() => void handlePickMedia()}
                    disabled={pickingMedia}
                    style={({ pressed }) => ({
                      flex: 1,
                      minHeight: layout.touchMin,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRightWidth: layout.borderWidth,
                      borderRightColor: colors.borderHairline,
                      backgroundColor: pressed ? colors.bgRecessed : colors.bgPrimary,
                    })}
                  >
                    <EditorialText variant="label">Replace</EditorialText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove media"
                    onPress={() => setMedia(undefined)}
                    style={({ pressed }) => ({
                      flex: 1,
                      minHeight: layout.touchMin,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: pressed ? colors.bgRecessed : colors.bgPrimary,
                    })}
                  >
                    <EditorialText variant="label" color={colors.accent}>
                      Remove
                    </EditorialText>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Attach media"
                onPress={() => void handlePickMedia()}
                disabled={pickingMedia}
                style={({ pressed }) => ({
                  minHeight: 68,
                  borderWidth: layout.borderWidth,
                  borderColor: mediaError
                    ? colors.accent
                    : colors.borderHairline,
                  borderRadius: radius.sharp,
                  backgroundColor: pressed ? colors.bgRecessed : colors.bgSubtle,
                  paddingHorizontal: spacing.base,
                  paddingVertical: spacing.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                })}
              >
                {pickingMedia ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <Ionicons
                    name={postType === 'image' ? 'image-outline' : 'videocam-outline'}
                    size={22}
                    color={colors.inkPrimary}
                  />
                )}
                <View style={{ flex: 1 }}>
                  <EditorialText variant="bodyMedium">
                    {postType === 'image'
                      ? 'Add photo'
                      : postType === 'short'
                        ? 'Add short video'
                        : 'Add video'}
                  </EditorialText>
                  <EditorialText variant="meta">
                    {postType === 'image'
                      ? 'Max 50 MB · JPG, PNG'
                      : 'Max 50 MB · MP4, MOV'}
                  </EditorialText>
                </View>
                <Ionicons name="add" size={20} color={colors.inkPrimary} />
              </Pressable>
            )}

            {mediaError ? (
              <EditorialText
                variant="meta"
                color={colors.accent}
                accessibilityLiveRegion="polite"
                style={{ marginTop: spacing.xs }}
              >
                {mediaError}
              </EditorialText>
            ) : null}
          </View>

          <HairlineDivider style={{ marginBottom: spacing.base }} />

          {/* Platform selector */}
          <PlatformSelector
            postType={postType}
            selected={selectedPlatforms}
            connectedPlatforms={connectedPlatformIds}
            onToggle={togglePlatform}
            error={platformError}
          />

          {/* Live preview */}
          <PostPreview
            postType={postType}
            caption={caption}
            platforms={selectedPlatforms}
            mediaUri={mediaUri}
          />
        </ScrollView>

        {/* Sticky bottom toolbar */}
        <View
          style={{
            height: 52,
            paddingHorizontal: spacing.screen,
            backgroundColor: colors.bgPrimary,
            borderTopWidth: layout.borderWidth,
            borderTopColor: colors.borderStrong,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save draft"
            onPress={() => void handleSaveDraft()}
            disabled={savingDraft || isPublishing}
            style={({ pressed }) => ({
              minHeight: layout.touchMin,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.xs,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            {savingDraft ? (
              <ActivityIndicator size="small" color={colors.inkPrimary} />
            ) : (
              <EditorialText variant="label" color={colors.inkMuted}>
                Save draft
              </EditorialText>
            )}
          </Pressable>

          <EditorialText
            variant="mono"
            color={isOverLimit ? colors.accent : colors.inkMuted}
          >
            {`${caption.length} / ${minCharLimit}`}
          </EditorialText>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
