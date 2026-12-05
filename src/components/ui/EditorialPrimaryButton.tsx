import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import EditorialText from '@/components/ui/EditorialText';
import { colors, layout, radius, spacing } from '@/theme/tokens';

interface EditorialPrimaryButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  loading?: boolean;
  size?: 'md' | 'compact';
  style?: StyleProp<ViewStyle>;
}

export default function EditorialPrimaryButton({
  title,
  loading = false,
  disabled = false,
  size = 'md',
  style,
  ...props
}: EditorialPrimaryButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  const isCompact = size === 'compact';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={isCompact ? { top: 6, bottom: 6, left: 6, right: 6 } : undefined}
      style={({ pressed }) => [
        {
          minHeight: isCompact ? 40 : layout.touchMin,
          paddingHorizontal: isCompact ? spacing.base : spacing.lg,
          paddingVertical: isCompact ? spacing.sm : spacing.md,
          borderRadius: radius.sharp,
          backgroundColor:
            pressed && !isDisabled ? colors.accentPressed : colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isDisabled ? 0.45 : 1,
        },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.onAccent} />
      ) : (
        <EditorialText
          variant={isCompact ? 'label' : 'bodyMedium'}
          color={colors.onAccent}
        >
          {title}
        </EditorialText>
      )}
    </Pressable>
  );
}
