import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialText from '@/components/ui/EditorialText';
import EditorialTopBar from '@/components/ui/EditorialTopBar';
import EmptyState from '@/components/ui/EmptyState';
import HairlineDivider from '@/components/ui/HairlineDivider';
import HairlineSegmentedBar from '@/components/ui/HairlineSegmentedBar';
import { PLATFORMS } from '@/constants/platforms';
import ConnectionCard from '@/features/connections/components/ConnectionCard';
import { useConnections } from '@/features/connections/hooks/useConnections';
import { colors, fonts, layout, radius, spacing } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    TextInput,
    View,
} from 'react-native';

type ConnectionFilter = 'all' | 'connected' | 'available';

export default function ConnectionList() {
  const {
    connections,
    loading,
    refreshing,
    connectingPlatform,
    error,
    errorPlatform,
    clearError,
    connect,
    disconnect,
    selectFacebookPage,
    getConnection,
    refresh,
  } = useConnections();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [filter, setFilter] = useState<ConnectionFilter>('all');

  const connectedCount = connections.filter(
    (c) => c.status === 'active',
  ).length;

  const filteredPlatforms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return PLATFORMS.filter((platform) => {
      const connection = getConnection(platform.id);
      const isActive = connection?.status === 'active';

      if (filter === 'connected' && !isActive) return false;
      if (filter === 'available' && isActive) return false;

      if (!query) return true;

      const nameMatch = platform.name.toLowerCase().includes(query);
      const accountMatch =
        connection?.accountName?.toLowerCase().includes(query) ?? false;
      return nameMatch || accountMatch;
    });
  }, [filter, getConnection, searchQuery]);

  const resetFilters = () => {
    setSearchQuery('');
    setFilter('all');
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bgPrimary }}>
        <EditorialTopBar
          title="Connections"
          borderVariant="strong"
          right={<EditorialText variant="mono">{`0 / ${PLATFORMS.length}`}</EditorialText>}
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
          <EditorialText variant="meta">Loading channels...</EditorialText>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPrimary }}>
      <EditorialTopBar
        title="Connections"
        borderVariant="strong"
        right={
          <EditorialText variant="monoStrong">
            {`${connectedCount} / ${PLATFORMS.length}`}
          </EditorialText>
        }
      />

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {/* Search bar */}
        <View
          style={{
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.md,
          }}
        >
          <View
            style={{
              minHeight: layout.touchMin,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.bgSubtle,
              borderWidth: layout.borderWidth,
              borderColor: searchFocused
                ? colors.inkPrimary
                : colors.borderHairline,
              borderRadius: radius.sharp,
              paddingLeft: spacing.md,
            }}
          >
            <Ionicons
              name="search-outline"
              size={18}
              color={colors.inkFaint}
              style={{ marginRight: spacing.sm }}
            />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder="Search platforms or accounts..."
              placeholderTextColor={colors.inkFaint}
              selectionColor={colors.accent}
              autoCapitalize="none"
              style={{
                flex: 1,
                minHeight: layout.touchMin - 2,
                fontFamily: fonts.bodyRegular,
                fontSize: 15,
                color: colors.inkPrimary,
                paddingVertical: spacing.sm,
              }}
            />
            {searchQuery.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearchQuery('')}
                style={({ pressed }) => ({
                  width: layout.touchMin,
                  height: layout.touchMin,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Ionicons name="close" size={18} color={colors.inkMuted} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Segmented filter bar */}
        <View
          style={{
            paddingHorizontal: spacing.screen,
            paddingVertical: spacing.md,
          }}
        >
          <HairlineSegmentedBar<ConnectionFilter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'connected', label: 'Connected' },
              { value: 'available', label: 'Available' },
            ]}
          />
        </View>

        <HairlineDivider variant="strong" />

        {error && !errorPlatform ? (
          <View
            style={{
              paddingHorizontal: spacing.screen,
              paddingTop: spacing.base,
            }}
          >
            <EditorialNotice
              tone="error"
              title="Connection error"
              message={error}
              onDismiss={clearError}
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
        ) : null}

        {filteredPlatforms.length === 0 ? (
          <EmptyState
            icon="link-outline"
            title="No matching channels"
            message={
              searchQuery.trim()
                ? `No channels match "${searchQuery.trim()}".`
                : filter === 'connected'
                  ? 'No channels are connected yet. Switch to All to link an account.'
                  : 'All available channels are already connected.'
            }
            actionLabel="Reset filters"
            actionVariant="outline"
            onAction={resetFilters}
          />
        ) : (
          filteredPlatforms.map((platform) => {
            const connection = getConnection(platform.id);
            return (
              <ConnectionCard
                key={platform.id}
                platform={platform}
                connection={connection}
                isConnecting={connectingPlatform === platform.id}
                errorMessage={errorPlatform === platform.id ? error : null}
                onDismissError={clearError}
                onConnect={() => {
                  void connect(platform.id).catch(() => {});
                }}
                onDisconnect={() => {
                  if (connection) {
                    void disconnect(connection.id).catch(() => {});
                  }
                }}
                onSelectFacebookPage={selectFacebookPage}
              />
            );
          })
        )}

        {/* Quiet platform requirements note */}
        <View
          style={{
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.lg,
          }}
        >
          <EditorialText variant="label" style={{ marginBottom: spacing.xs }}>
            Channel notes
          </EditorialText>
          <EditorialText variant="meta" style={{ lineHeight: 20 }}>
            {
              'Instagram requires a Business or Creator account (Images, Reels, Videos).\nFacebook publishes to Pages you manage (Images, Reels, Videos).\nYouTube and TikTok upload privately until platform review.'
            }
          </EditorialText>
        </View>
      </ScrollView>
    </View>
  );
}
