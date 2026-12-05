import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import EditorialText from '@/components/ui/EditorialText';
import { colors, layout, radius, spacing } from '@/theme/tokens';

interface EditorialOutlineButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  tone?: 'default' | 'accent';
  size?: 'md' | 'compact';
  loading?: boolean;
  leftSlot?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function EditorialOutlineButton({
  title,
  tone = 'default',
  size = 'md',
  loading = false,
  disabled = false,
  leftSlot,
  style,
  ...props
}: EditorialOutlineButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  const isCompact = size === 'compact';
  const borderColor =
    tone === 'accent' ? colors.accent : colors.borderStrong;
  const textColor =
    tone === 'accent' ? colors.accent : colors.inkPrimary;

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
          paddingHorizontal: isCompact ? spacing.md : spacing.base,
          paddingVertical: isCompact ? spacing.sm : spacing.md,
          borderRadius: radius.sharp,
          borderWidth: layout.borderWidth,
          borderColor,
          backgroundColor:
            pressed && !isDisabled ? colors.bgSubtle : colors.bgPrimary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isDisabled ? 0.45 : 1,
        },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {leftSlot}
          <EditorialText
            variant={isCompact ? 'label' : 'bodyMedium'}
            color={textColor}
          >
            {title}
          </EditorialText>
        </View>
      )}
    </Pressable>
  );
}
