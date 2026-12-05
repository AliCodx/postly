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
              paddingHorizontal: spacing.base,
              borderRadius: radius.sharp,
              backgroundColor:
                pressed && !isDisabled ? colors.accentPressed : colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.onAccent} />
            ) : (
              <EditorialText
                variant="label"
                color={colors.onAccent}
                numberOfLines={1}
              >
                {title}
              </EditorialText>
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
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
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
          variant="bodyMedium"
          color={colors.onAccent}
          numberOfLines={1}
        >
          {title}
        </EditorialText>
      )}
    </Pressable>
  );
}
