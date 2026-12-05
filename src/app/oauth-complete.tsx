import EditorialText from '@/components/ui/EditorialText';
import { colors, spacing } from '@/theme/tokens';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

WebBrowser.maybeCompleteAuthSession();

export default function OAuthCompleteScreen() {
  useEffect(() => {
    router.replace('/(tabs)/connections' as const);
  }, []);

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bgPrimary,
        padding: spacing.lg,
        gap: spacing.md,
      }}
    >
      <ActivityIndicator size="large" color={colors.accent} />
      <EditorialText variant="secondary">
        Completing account connection...
      </EditorialText>
    </View>
  );
}
