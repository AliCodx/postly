import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  Platform,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import EditorialText from '@/components/ui/EditorialText';
import { colors, fonts, layout, radius, spacing } from '@/theme/tokens';

interface EditorialInputProps extends TextInputProps {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label?: string;
  labelRight?: ReactNode;
  error?: string;
  helperText?: string;
  rightAction?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

export default function EditorialInput({
  ref,
  label,
  labelRight,
  error,
  helperText,
  rightAction,
  containerStyle,
  style,
  onFocus,
  onBlur,
  accessibilityLabel,
  ...props
}: EditorialInputProps) {
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? colors.accent
    : focused
      ? colors.inkPrimary
      : colors.borderHairline;

  return (
    <View style={containerStyle}>
      {(label || labelRight) && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: spacing.sm,
          }}
        >
          {label ? <EditorialText variant="label">{label}</EditorialText> : <View />}
          {labelRight}
        </View>
      )}

      <View
        style={{
          minHeight: layout.touchMin,
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.bgSubtle,
          borderWidth: layout.borderWidth,
          borderColor,
          borderRadius: radius.sharp,
        }}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={accessibilityLabel ?? label}
          placeholderTextColor={colors.inkFaint}
          selectionColor={colors.accent}
          underlineColorAndroid="transparent"
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            {
              flex: 1,
              minHeight: layout.touchMin - 2,
              paddingHorizontal: spacing.base,
              paddingVertical: Platform.OS === 'android' ? 0 : spacing.md,
              fontFamily: fonts.bodyRegular,
              fontSize: 15,
              lineHeight: 20,
              color: colors.inkPrimary,
              backgroundColor: 'transparent',
              ...(Platform.OS === 'android'
                ? { includeFontPadding: false, textAlignVertical: 'center' as const }
                : {}),
              ...(Platform.OS === 'web' ? ({ outlineWidth: 0 } as object) : {}),
            },
            style,
          ]}
          {...props}
        />
        {rightAction}
      </View>

      {error ? (
        <EditorialText
          variant="meta"
          color={colors.accent}
          accessibilityLiveRegion="polite"
          style={{ marginTop: spacing.xs }}
        >
          {error}
        </EditorialText>
      ) : helperText ? (
        <EditorialText
          variant="meta"
          color={colors.inkMuted}
          style={{ marginTop: spacing.xs }}
        >
          {helperText}
        </EditorialText>
      ) : null}
    </View>
  );
}
