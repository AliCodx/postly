import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import EditorialNotice from '@/components/ui/EditorialNotice';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';
import EditorialText from '@/components/ui/EditorialText';
import EditorialTopBar from '@/components/ui/EditorialTopBar';
import HairlineDivider from '@/components/ui/HairlineDivider';
import ScreenWrapper from '@/components/ui/ScreenWrapper';
import { PLATFORMS } from '@/constants/platforms';
import { useAuth } from '@/features/auth/hooks/useAuth';
import authService from '@/features/auth/services/auth-service';
import { useConnections } from '@/features/connections/hooks/useConnections';
import { useHistory } from '@/features/history/hooks/useHistory';
import { colors, fonts, layout, radius, spacing } from '@/theme/tokens';
import { getInitials } from '@/utils/editorial-helpers';

export default function ProfileScreen() {
  const { user, loading: authLoading } = useAuth();
  const { connections, loading: connectionsLoading } = useConnections();
  const { posts, loading: historyLoading } = useHistory();

  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | undefined>();

  const stats = useMemo(() => {
    const connectedCount = connections.filter(
      (c) => c.status === 'active',
    ).length;
    const draftCount = posts.filter((p) => p.platforms.length === 0).length;
    const failedCount = posts.reduce(
      (sum, p) =>
        sum + p.platforms.filter((target) => target.status === 'failed').length,
      0,
    );
    return {
      totalPosts: posts.length,
      connectedCount,
      draftCount,
      failedCount,
    };
  }, [connections, posts]);

  const hasPasswordProvider = useMemo(
    () =>
      user?.providerData.some((p) => p.providerId === 'password') ?? false,
    [user],
  );

  const hasGoogleProvider = useMemo(
    () =>
      user?.providerData.some((p) => p.providerId === 'google.com') ?? false,
    [user],
  );

  const displayName =
    user?.displayName?.trim() || user?.email?.split('@')[0] || 'Creator';
  const email = user?.email || 'Not signed in';
  const initials = getInitials(user?.displayName, user?.email);

  const providerSummary = !user
    ? 'Sign in to sync channels and publishing history'
    : hasGoogleProvider && hasPasswordProvider
      ? 'Google and email account'
      : hasGoogleProvider
        ? 'Signed in with Google'
        : 'Email and password account';

  const handleSignOut = async () => {
    setSignOutError(undefined);
    setSigningOut(true);
    try {
      await authService.signOut();
      router.replace('/(auth)/login' as const);
    } catch (e) {
      console.error('Sign out error:', e);
      setSignOutError(
        e instanceof Error ? e.message : 'Could not sign out. Please try again.',
      );
      setSigningOut(false);
    }
  };

  if (authLoading) {
    return (
      <ScreenWrapper>
        <EditorialTopBar title="Profile" borderVariant="strong" />
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.md,
          }}
        >
          <ActivityIndicator size="large" color={colors.accent} />
          <EditorialText variant="meta">Loading profile...</EditorialText>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <EditorialTopBar title="Profile" borderVariant="strong" />

      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
      >
        {/* Identity Header */}
        <View
          style={{
            padding: spacing.screen,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.base,
          }}
        >
          <View
            style={{
              width: 54,
              height: 54,
              borderRadius: radius.sharp,
              backgroundColor: colors.inkPrimary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <EditorialText
              variant="h2"
              color={colors.bgPrimary}
              style={{ fontFamily: fonts.headingBold, fontSize: 20 }}
            >
              {initials}
            </EditorialText>
          </View>

          <View style={{ flex: 1 }}>
            <EditorialText variant="h1" numberOfLines={1} style={{ fontSize: 20 }}>
              {displayName}
            </EditorialText>
            <EditorialText variant="secondary" numberOfLines={1}>
              {email}
            </EditorialText>
            <EditorialText
              variant="meta"
              color={colors.inkMuted}
              numberOfLines={1}
              style={{ marginTop: 2 }}
            >
              {providerSummary}
            </EditorialText>
          </View>
        </View>

        {/* 2x2 Hairline Stats Grid */}
        <View
          style={{
            borderTopWidth: layout.borderWidth,
            borderBottomWidth: layout.borderWidth,
            borderColor: colors.borderStrong,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              borderBottomWidth: layout.borderWidth,
              borderBottomColor: colors.borderHairline,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Total posts: ${stats.totalPosts}`}
              onPress={() => router.push('/(tabs)/history' as const)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 84,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.base,
                borderRightWidth: layout.borderWidth,
                borderRightColor: colors.borderHairline,
                backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
              })}
            >
              <EditorialText variant="monoStat">
                {historyLoading ? '—' : stats.totalPosts}
              </EditorialText>
              <EditorialText variant="meta" style={{ marginTop: spacing.xs }}>
                Total posts
              </EditorialText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Connected channels: ${stats.connectedCount}`}
              onPress={() => router.push('/(tabs)/connections' as const)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 84,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.base,
                backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
              })}
            >
              <EditorialText variant="monoStat">
                {connectionsLoading ? '—' : stats.connectedCount}
              </EditorialText>
              <EditorialText variant="meta" style={{ marginTop: spacing.xs }}>
                Connected channels
              </EditorialText>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Saved drafts: ${stats.draftCount}`}
              onPress={() => router.push('/(tabs)/history' as const)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 84,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.base,
                borderRightWidth: layout.borderWidth,
                borderRightColor: colors.borderHairline,
                backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
              })}
            >
              <EditorialText variant="monoStat">
                {historyLoading ? '—' : stats.draftCount}
              </EditorialText>
              <EditorialText variant="meta" style={{ marginTop: spacing.xs }}>
                Saved drafts
              </EditorialText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Failed targets: ${stats.failedCount}`}
              onPress={() => router.push('/(tabs)/history' as const)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 84,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.base,
                backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
              })}
            >
              <EditorialText
                variant="monoStat"
                color={
                  !historyLoading && stats.failedCount > 0
                    ? colors.accent
                    : colors.inkPrimary
                }
              >
                {historyLoading ? '—' : stats.failedCount}
              </EditorialText>
              <EditorialText variant="meta" style={{ marginTop: spacing.xs }}>
                Failed targets
              </EditorialText>
            </Pressable>
          </View>
        </View>

        {/* Clean hairline preference rows */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Connected channels"
          onPress={() => router.push('/(tabs)/connections' as const)}
          style={({ pressed }) => ({
            minHeight: 58,
            paddingHorizontal: spacing.screen,
            paddingVertical: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
          })}
        >
          <View style={{ flex: 1 }}>
            <EditorialText variant="bodyMedium">Connected channels</EditorialText>
            <EditorialText variant="meta">
              {`${stats.connectedCount} of ${PLATFORMS.length} linked`}
            </EditorialText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
        </Pressable>

        <HairlineDivider />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Publish history"
          onPress={() => router.push('/(tabs)/history' as const)}
          style={({ pressed }) => ({
            minHeight: 58,
            paddingHorizontal: spacing.screen,
            paddingVertical: spacing.md,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
          })}
        >
          <View style={{ flex: 1 }}>
            <EditorialText variant="bodyMedium">Publish history</EditorialText>
            <EditorialText variant="meta">
              Review past posts and retries
            </EditorialText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
        </Pressable>

        <HairlineDivider />

        {hasPasswordProvider ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset password"
              onPress={() =>
                router.push({
                  pathname: '/(auth)/forgot-password' as never,
                  params: user?.email ? { email: user.email } : undefined,
                } as never)
              }
              style={({ pressed }) => ({
                minHeight: 58,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
              })}
            >
              <View style={{ flex: 1 }}>
                <EditorialText variant="bodyMedium">Reset password</EditorialText>
                <EditorialText variant="meta">
                  Send a password reset link by email
                </EditorialText>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.inkFaint}
              />
            </Pressable>

            <HairlineDivider />
          </>
        ) : null}

        {/* Auth action row: Sign in (if unauthenticated) or Sign out with inline confirmation */}
        {!user ? (
          <View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in"
              onPress={() => router.replace('/(auth)/login' as const)}
              style={({ pressed }) => ({
                minHeight: 58,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
              })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <Ionicons
                  name="log-in-outline"
                  size={20}
                  color={colors.accent}
                />
                <EditorialText variant="bodyMedium" color={colors.accent}>
                  Sign in
                </EditorialText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
            </Pressable>
            <HairlineDivider />
          </View>
        ) : (
          <View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              onPress={() => setConfirmingSignOut((prev) => !prev)}
              disabled={signingOut}
              style={({ pressed }) => ({
                minHeight: 58,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
              })}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <Ionicons
                  name="log-out-outline"
                  size={20}
                  color={colors.accent}
                />
                <EditorialText variant="bodyMedium" color={colors.accent}>
                  Sign out
                </EditorialText>
              </View>
              <Ionicons
                name={confirmingSignOut ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.inkFaint}
              />
            </Pressable>

            {confirmingSignOut ? (
              <View
                style={{
                  paddingHorizontal: spacing.screen,
                  paddingBottom: spacing.base,
                  paddingTop: spacing.sm,
                  backgroundColor: colors.bgSubtle,
                  borderTopWidth: layout.borderWidth,
                  borderTopColor: colors.borderHairline,
                  gap: spacing.md,
                }}
              >
                <EditorialText variant="secondary">
                  Sign out of Postly on this device?
                </EditorialText>

                {signOutError ? (
                  <EditorialNotice
                    tone="error"
                    message={signOutError}
                    onDismiss={() => setSignOutError(undefined)}
                  />
                ) : null}

                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <EditorialOutlineButton
                    title="Cancel"
                    disabled={signingOut}
                    onPress={() => setConfirmingSignOut(false)}
                    style={{ flex: 1 }}
                  />
                  <EditorialPrimaryButton
                    title="Sign out"
                    loading={signingOut}
                    onPress={() => void handleSignOut()}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ) : null}

            <HairlineDivider />
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}
