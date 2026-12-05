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

  if (isCompact) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        style={[
          {
            minHeight: layout.touchMin,
            justifyContent: 'center',
            opacity: isDisabled ? 0.45 : 1,
          },
          style,
        ]}
        {...props}
      >
        {({ pressed }) => (
          <View
            style={{
              minHeight: 38,
              paddingHorizontal: spacing.md,
              borderRadius: radius.sharp,
              borderWidth: layout.borderWidth,
              borderColor,
              backgroundColor:
                pressed && !isDisabled ? colors.bgRecessed : colors.bgPrimary,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.sm,
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color={textColor} />
            ) : (
              <>
                {leftSlot}
                <EditorialText
                  variant="label"
                  color={textColor}
                  numberOfLines={1}
                >
                  {title}
                </EditorialText>
              </>
            )}
          </View>
        )}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          minHeight: layout.touchMin,
          paddingHorizontal: spacing.base,
          paddingVertical: spacing.md,
          borderRadius: radius.sharp,
          borderWidth: layout.borderWidth,
          borderColor,
          backgroundColor:
            pressed && !isDisabled ? colors.bgRecessed : colors.bgPrimary,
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
            variant="bodyMedium"
            color={textColor}
            numberOfLines={1}
          >
            {title}
          </EditorialText>
        </View>
      )}
    </Pressable>
  );
}
