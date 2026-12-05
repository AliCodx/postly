import EditorialText from '@/components/ui/EditorialText';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { colors, spacing } from '@/theme/tokens';
import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

export default function Index() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.bgPrimary,
          gap: spacing.md,
        }}
      >
        <ActivityIndicator size="large" color={colors.accent} />
        <EditorialText variant="meta">Loading workspace...</EditorialText>
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href={'/(tabs)'} />;
  }

  return <Redirect href={'/(auth)/login'} />;
}
