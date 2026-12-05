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

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split('@')[0] || 'P';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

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
      user?.providerData.some((p) => p.providerId === 'password') ?? true,
    [user],
  );

  const hasGoogleProvider = useMemo(
    () =>
      user?.providerData.some((p) => p.providerId === 'google.com') ?? false,
    [user],
  );

  const displayName =
    user?.displayName?.trim() || user?.email?.split('@')[0] || 'Creator';
  const email = user?.email || 'No email on file';
  const initials = getInitials(user?.displayName, user?.email);

  const providerSummary = hasGoogleProvider && hasPasswordProvider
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
        <EditorialTopBar
          title="Profile"
          borderVariant="strong"
          right={<EditorialText variant="mono">v1.0.0</EditorialText>}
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
          <EditorialText variant="meta">Loading profile...</EditorialText>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <EditorialTopBar
        title="Profile"
        borderVariant="strong"
        right={<EditorialText variant="mono">v1.0.0</EditorialText>}
      />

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
            <View
              style={{
                flex: 1,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.base,
                borderRightWidth: layout.borderWidth,
                borderRightColor: colors.borderHairline,
              }}
            >
              <EditorialText variant="monoStat">
                {historyLoading ? '—' : stats.totalPosts}
              </EditorialText>
              <EditorialText variant="meta" style={{ marginTop: spacing.xs }}>
                Total posts
              </EditorialText>
            </View>
            <View
              style={{
                flex: 1,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.base,
              }}
            >
              <EditorialText variant="monoStat">
                {connectionsLoading ? '—' : stats.connectedCount}
              </EditorialText>
              <EditorialText variant="meta" style={{ marginTop: spacing.xs }}>
                Connected channels
              </EditorialText>
            </View>
          </View>

          <View style={{ flexDirection: 'row' }}>
            <View
              style={{
                flex: 1,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.base,
                borderRightWidth: layout.borderWidth,
                borderRightColor: colors.borderHairline,
              }}
            >
              <EditorialText variant="monoStat">
                {historyLoading ? '—' : stats.draftCount}
              </EditorialText>
              <EditorialText variant="meta" style={{ marginTop: spacing.xs }}>
                Saved drafts
              </EditorialText>
            </View>
            <View
              style={{
                flex: 1,
                paddingHorizontal: spacing.screen,
                paddingVertical: spacing.base,
              }}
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
            </View>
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

        {/* Sign out row with inline confirmation */}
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
      </ScrollView>
    </ScreenWrapper>
  );
}
