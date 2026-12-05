import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';
import EditorialText from '@/components/ui/EditorialText';
import EditorialTopBar from '@/components/ui/EditorialTopBar';
import HairlineDivider from '@/components/ui/HairlineDivider';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useConnections } from '@/features/connections/hooks/useConnections';
import PlatformSelector from '@/features/posts/components/PlatformSelector';
import PostPreview from '@/features/posts/components/PostPreview';
import PostTypeSelector from '@/features/posts/components/PostTypeSelector';
import { useCreatePost } from '@/features/posts/hooks/useCreatePost';
import postService from '@/features/posts/services/post-service';
import { colors, fonts, layout, radius, spacing } from '@/theme/tokens';
import type { PlatformId } from '@/types/global.types';
import { getEffectiveCharLimit, getInitials } from '@/utils/editorial-helpers';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

const PRESET_HASHTAGS = [
  '#viral',
  '#reels',
  '#shorts',
  '#trending',
  '#creator',
  '#postly',
];

export default function CreatePostForm() {
  const { user } = useAuth();
  const {
    postType,
    setPostType,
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
    publish,
    resetForm,
  } = useCreatePost();

  const { connections } = useConnections();
  const [pickingMedia, setPickingMedia] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [captionFocused, setCaptionFocused] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | undefined>();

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

  const displayName =
    user?.displayName?.trim() || user?.email?.split('@')[0] || 'Creator';
  const initials = getInitials(user?.displayName, user?.email);

  const captionError = isOverLimit
    ? `Caption exceeds the ${minCharLimit.toLocaleString()}-character limit for your selected channels.`
    : attemptedSubmit && !caption.trim()
      ? 'Enter a caption before publishing.'
      : undefined;

  const mediaError =
    attemptedSubmit && !mediaUri
      ? 'Attach a photo or video before publishing.'
      : undefined;

  const platformError =
    attemptedSubmit && selectedPlatforms.length === 0
      ? 'Select at least one connected channel.'
      : undefined;

  const addMediaToolbarLabel =
    postType === 'image'
      ? '+ Photo'
      : postType === 'short'
        ? '+ Short'
        : '+ Video';

  const handleAddHashtag = (tag: string) => {
    setCaption((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed} ${tag}` : tag;
    });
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
    setAttemptedSubmit(true);
    setSuccessMessage(null);
    setLocalError(undefined);

    if (isOverLimit) {
      return;
    }

    const ok = await publish();
    if (ok) {
      setAttemptedSubmit(false);
      setSuccessMessage('Post queued and publishing to your selected channels.');
    }
  };

  const handleSaveDraft = async () => {
    setAttemptedSubmit(true);
    setLocalError(undefined);
    setSuccessMessage(null);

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
      setAttemptedSubmit(false);
      setSuccessMessage('Saved as a draft in your history.');
    } catch (e) {
      console.error(e);
      setLocalError(e instanceof Error ? e.message : 'Failed to save draft.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleClear = () => {
    resetForm();
    setAttemptedSubmit(false);
    setLocalError(undefined);
    setSuccessMessage(null);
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
              onPress={handleClear}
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
        center={<EditorialText variant="title">New post</EditorialText>}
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
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.base,
            paddingBottom: spacing.xl,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Author / audience row */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.md,
              paddingBottom: spacing.md,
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
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: radius.sharp,
                  backgroundColor: colors.inkPrimary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <EditorialText
                  variant="label"
                  color={colors.bgPrimary}
                  style={{ fontFamily: fonts.headingBold }}
                >
                  {initials}
                </EditorialText>
              </View>
              <View style={{ flex: 1 }}>
                <EditorialText variant="bodyMedium" numberOfLines={1}>
                  {displayName}
                </EditorialText>
                <EditorialText variant="meta" numberOfLines={1}>
                  Cross-channel post
                </EditorialText>
              </View>
            </View>

            <EditorialText variant="mono" color={colors.inkMuted}>
              {`${selectedPlatforms.length} selected`}
            </EditorialText>
          </View>

          <HairlineDivider style={{ marginBottom: spacing.base }} />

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

          {showBannerError && bannerError ? (
            <EditorialNotice
              tone="error"
              message={bannerError}
              onDismiss={() => setLocalError(undefined)}
              style={{ marginBottom: spacing.base }}
            />
          ) : null}

          {/* Post format */}
          <PostTypeSelector selected={postType} onSelect={setPostType} />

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
              {PRESET_HASHTAGS.map((tag) => (
                <Pressable
                  key={tag}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${tag}`}
                  onPress={() => handleAddHashtag(tag)}
                  style={({ pressed }) => ({
                    minHeight: layout.touchMin,
                    justifyContent: 'center',
                    opacity: pressed ? 0.55 : 1,
                  })}
                >
                  <EditorialText variant="label" color={colors.inkPrimary}>
                    {tag}
                  </EditorialText>
                </Pressable>
              ))}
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
                    Max 50 MB · JPG, PNG, MP4, MOV
                  </EditorialText>
                </View>
                <Ionicons name="add" size={20} color={colors.inkPrimary} />
              </Pressable>
            )}

            {mediaError ? (
              <EditorialText
                variant="meta"
                color={colors.accent}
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.base }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={addMediaToolbarLabel}
              onPress={() => void handlePickMedia()}
              disabled={pickingMedia || isPublishing}
              style={({ pressed }) => ({
                minHeight: layout.touchMin,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.xs,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Ionicons
                name={postType === 'image' ? 'image-outline' : 'videocam-outline'}
                size={18}
                color={colors.inkPrimary}
              />
              <EditorialText variant="label">{addMediaToolbarLabel}</EditorialText>
            </Pressable>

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
          </View>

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
