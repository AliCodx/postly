import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialText from '@/components/ui/EditorialText';
import EditorialTopBar from '@/components/ui/EditorialTopBar';
import EmptyState from '@/components/ui/EmptyState';
import HairlineDivider from '@/components/ui/HairlineDivider';
import HairlineSegmentedBar from '@/components/ui/HairlineSegmentedBar';
import HistoryCard from '@/features/history/components/HistoryCard';
import PostDetailModal from '@/features/history/components/PostDetailModal';
import { useHistory } from '@/features/history/hooks/useHistory';
import { colors, layout, spacing } from '@/theme/tokens';
import type { PostType } from '@/types/global.types';
import { groupPostsByDate } from '@/utils/editorial-helpers';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  View,
} from 'react-native';

type FilterType = 'all' | PostType;

export default function HistoryList() {
  const { status } = useLocalSearchParams<{ status?: string }>();
  const statusFilter =
    status === 'failed' || status === 'draft' ? status : null;

  const { posts, loading, refreshing, error, refresh, deletePost, retryTargets } =
    useHistory();
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [activePostId, setActivePostId] = useState<string | null>(null);

  const activePost = useMemo(
    () => (activePostId ? posts.find((p) => p.id === activePostId) ?? null : null),
    [activePostId, posts],
  );

  const filteredPosts = useMemo(() => {
    const byType =
      selectedFilter === 'all'
        ? posts
        : posts.filter((p) => p.type === selectedFilter);
    if (statusFilter === 'draft') {
      return byType.filter((p) => p.platforms.length === 0);
    }
    if (statusFilter === 'failed') {
      return byType.filter((p) =>
        p.platforms.some((t) => t.status === 'failed'),
      );
    }
    return byType;
  }, [posts, selectedFilter, statusFilter]);

  const sections = useMemo(() => groupPostsByDate(filteredPosts), [filteredPosts]);

  const hasActiveFilter = selectedFilter !== 'all' || statusFilter !== null;
  const displayedCount = hasActiveFilter ? filteredPosts.length : posts.length;
  const countLabel = `${displayedCount} ${displayedCount === 1 ? 'post' : 'posts'}`;

  const clearStatusFilter = () => {
    router.setParams({ status: undefined } as never);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bgPrimary }}>
        <EditorialTopBar
          title="History"
          borderVariant="strong"
          right={<EditorialText variant="mono">0 posts</EditorialText>}
        />
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.md,
          }}
        >
          <ActivityIndicator size="large" color={colors.accent} />
          <EditorialText variant="meta">Loading history...</EditorialText>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPrimary }}>
      <EditorialTopBar
        title="History"
        borderVariant="strong"
        right={<EditorialText variant="monoStrong">{countLabel}</EditorialText>}
      />

      <View
        style={{
          paddingHorizontal: spacing.screen,
          paddingVertical: spacing.md,
          backgroundColor: colors.bgPrimary,
        }}
      >
        <HairlineSegmentedBar<FilterType>
          value={selectedFilter}
          onChange={setSelectedFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'image', label: 'Images' },
            { value: 'short', label: 'Shorts' },
            { value: 'video', label: 'Videos' },
          ]}
        />
      </View>

      {statusFilter ? (
        <View
          style={{
            paddingHorizontal: spacing.screen,
            paddingBottom: spacing.sm,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <EditorialText variant="label">
            {statusFilter === 'failed'
              ? 'Showing failed posts'
              : 'Showing saved drafts'}
          </EditorialText>
          <Pressable
            accessibilityRole="button"
            onPress={clearStatusFilter}
            style={({ pressed }) => ({
              minHeight: layout.touchMin,
              justifyContent: 'center',
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <EditorialText variant="label" color={colors.accent}>
              Show all
            </EditorialText>
          </Pressable>
        </View>
      ) : null}

      <HairlineDivider variant="strong" />

      {error && posts.length === 0 ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: spacing.xl,
            gap: spacing.base,
          }}
        >
          <EditorialText variant="h2" style={{ textAlign: 'center' }}>
            Could not load history
          </EditorialText>
          <EditorialText variant="secondary" style={{ textAlign: 'center' }}>
            {error}
          </EditorialText>
          <EditorialOutlineButton
            title="Try again"
            onPress={() => void refresh()}
          />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={
            error && posts.length > 0 ? (
              <View
                style={{
                  paddingHorizontal: spacing.screen,
                  paddingVertical: spacing.base,
                  borderBottomWidth: layout.borderWidth,
                  borderBottomColor: colors.borderHairline,
                }}
              >
                <EditorialNotice
                  tone="error"
                  title="Could not refresh history"
                  message={error}
                  action={
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void refresh()}
                      hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
                      style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
                    >
                      <EditorialText variant="label" color={colors.accent}>
                        Try again
                      </EditorialText>
                    </Pressable>
                  }
                />
              </View>
            ) : undefined
          }
          renderSectionHeader={({ section }) => (
            <View
              style={{
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.sm,
                backgroundColor: colors.bgSubtle,
                borderBottomWidth: layout.borderWidth,
                borderBottomColor: colors.borderHairline,
              }}
            >
              <EditorialText variant="mono" color={colors.inkMuted}>
                {section.title}
              </EditorialText>
            </View>
          )}
          renderItem={({ item }) => (
            <HistoryCard
              post={item}
              onPress={(p) => setActivePostId(p.id)}
            />
          )}
          contentContainerStyle={
            sections.length === 0
              ? { flexGrow: 1 }
              : { paddingBottom: spacing.xl }
          }
          ListEmptyComponent={
            statusFilter ? (
              <EmptyState
                icon="time-outline"
                title={
                  statusFilter === 'failed'
                    ? 'No failed posts'
                    : 'No saved drafts'
                }
                message="Nothing here right now."
                actionLabel="Show all posts"
                actionVariant="outline"
                onAction={() => {
                  clearStatusFilter();
                  setSelectedFilter('all');
                }}
              />
            ) : (
              <EmptyState
                icon="time-outline"
                title="No posts yet"
                message={
                  selectedFilter === 'all'
                    ? 'Posts and drafts you create will appear here grouped by date.'
                    : `No ${selectedFilter} posts found in your history.`
                }
                actionLabel={selectedFilter === 'all' ? 'Create post' : 'Show all posts'}
                actionVariant={selectedFilter === 'all' ? 'primary' : 'outline'}
                onAction={() => {
                  if (selectedFilter === 'all') {
                    router.push('/(tabs)' as const);
                  } else {
                    setSelectedFilter('all');
                  }
                }}
              />
            )
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <PostDetailModal
        post={activePost}
        visible={Boolean(activePost)}
        onClose={() => setActivePostId(null)}
        onDelete={deletePost}
        onRetry={retryTargets}
      />
    </View>
  );
}
