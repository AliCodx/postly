import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';
import EditorialText from '@/components/ui/EditorialText';
import { colors, layout, radius, spacing } from '@/theme/tokens';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface EmptyStateProps {
  icon?: IoniconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: 'primary' | 'outline';
}

export default function EmptyState({
  icon = 'document-text-outline',
  title,
  message,
  actionLabel,
  onAction,
  actionVariant = 'primary',
}: EmptyStateProps) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.xl,
      }}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: radius.sharp,
          borderWidth: layout.borderWidth,
          borderColor: colors.borderStrong,
          backgroundColor: colors.bgSubtle,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.base,
        }}
      >
        <Ionicons name={icon} size={22} color={colors.inkPrimary} />
      </View>

      <EditorialText
        accessibilityRole="header"
        variant="h2"
        style={{ textAlign: 'center', marginBottom: spacing.sm }}
      >
        {title}
      </EditorialText>

      {message ? (
        <EditorialText
          variant="secondary"
          style={{ textAlign: 'center', maxWidth: 300 }}
        >
          {message}
        </EditorialText>
      ) : null}

      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.lg }}>
          {actionVariant === 'primary' ? (
            <EditorialPrimaryButton title={actionLabel} onPress={onAction} />
          ) : (
            <EditorialOutlineButton title={actionLabel} onPress={onAction} />
          )}
        </View>
      ) : null}
    </View>
  );
}
