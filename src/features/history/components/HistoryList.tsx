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
import type { PublishedPost } from '@/features/posts/types/post.types';
import { colors, layout, spacing } from '@/theme/tokens';
import type { PostType } from '@/types/global.types';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    SectionList,
    View,
} from 'react-native';

type FilterType = 'all' | PostType;

interface HistorySection {
  title: string;
  data: PublishedPost[];
}

function getLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatSectionTitle(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return 'Earlier';

  const now = new Date();
  const todayKey = getLocalDayKey(now);

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getLocalDayKey(yesterday);

  const postKey = getLocalDayKey(date);
  const shortMonthDay = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  if (postKey === todayKey) return `Today · ${shortMonthDay}`;
  if (postKey === yesterdayKey) return `Yesterday · ${shortMonthDay}`;

  if (date.getFullYear() !== now.getFullYear()) {
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  return shortMonthDay;
}

export default function HistoryList() {
  const { posts, loading, refreshing, error, refresh, deletePost, retryTargets } =
    useHistory();
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('all');
  const [activePostId, setActivePostId] = useState<string | null>(null);

  const activePost = useMemo(
    () => (activePostId ? posts.find((p) => p.id === activePostId) ?? null : null),
    [activePostId, posts],
  );

  const filteredPosts = useMemo(() => {
    if (selectedFilter === 'all') return posts;
    return posts.filter((p) => p.type === selectedFilter);
  }, [posts, selectedFilter]);

  const sections = useMemo<HistorySection[]>(() => {
    const groups = new Map<string, HistorySection>();
    for (const post of filteredPosts) {
      const date = new Date(post.createdAt);
      const key = Number.isNaN(date.getTime()) ? 'unknown' : getLocalDayKey(date);
      const existing = groups.get(key);
      if (existing) {
        existing.data.push(post);
      } else {
        groups.set(key, {
          title: formatSectionTitle(post.createdAt),
          data: [post],
        });
      }
    }
    return Array.from(groups.values());
  }, [filteredPosts]);

  const countLabel = `${posts.length} ${posts.length === 1 ? 'post' : 'posts'}`;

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
