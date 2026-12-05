import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EditorialText from '@/components/ui/EditorialText';
import { colors, layout, radius, spacing } from '@/theme/tokens';

interface EditorialNoticeProps {
  tone?: 'error' | 'info' | 'success';
  title?: string;
  message: string;
  onDismiss?: () => void;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function EditorialNotice({
  tone = 'info',
  title,
  message,
  onDismiss,
  action,
  style,
}: EditorialNoticeProps) {
  const isError = tone === 'error';
  const isSuccess = tone === 'success';

  const iconName = isError
    ? 'alert-circle-outline'
    : isSuccess
      ? 'checkmark-circle-outline'
      : 'information-circle-outline';

  const iconColor = isError ? colors.accent : colors.inkPrimary;
  const borderColor = isError ? colors.accent : colors.borderStrong;
  const backgroundColor = isError ? colors.bgPrimary : colors.bgSubtle;

  return (
    <View
      accessibilityRole={isError ? 'alert' : 'text'}
      style={[
        {
          borderWidth: layout.borderWidth,
          borderColor,
          borderRadius: radius.sharp,
          backgroundColor,
          padding: spacing.md,
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: spacing.sm,
        },
        style,
      ]}
    >
      <Ionicons
        name={iconName}
        size={18}
        color={iconColor}
        style={{ marginTop: 2 }}
      />
      <View style={{ flex: 1 }}>
        {title ? (
          <EditorialText
            variant="label"
            color={isError ? colors.accent : colors.inkPrimary}
            style={{ marginBottom: 2 }}
          >
            {title}
          </EditorialText>
        ) : null}
        <EditorialText
          variant="meta"
          color={isError ? colors.accent : colors.inkPrimary}
          style={{ lineHeight: 19 }}
        >
          {message}
        </EditorialText>
        {action ? <View style={{ marginTop: spacing.sm }}>{action}</View> : null}
      </View>

      {onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss notice"
          onPress={onDismiss}
          style={({ pressed }) => ({
            minWidth: layout.touchMin,
            minHeight: layout.touchMin,
            marginTop: -spacing.md,
            marginRight: -spacing.md,
            marginBottom: -spacing.md,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.5 : 1,
          })}
        >
          <Ionicons name="close" size={18} color={iconColor} />
        </Pressable>
      ) : null}
    </View>
  );
}
