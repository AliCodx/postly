import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EditorialText from '@/components/ui/EditorialText';
import { colors, layout, spacing } from '@/theme/tokens';

interface EditorialTopBarProps {
  title?: string;
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  onBack?: () => void;
  borderVariant?: 'hairline' | 'strong';
  style?: StyleProp<ViewStyle>;
}

export default function EditorialTopBar({
  title,
  left,
  center,
  right,
  onBack,
  borderVariant = 'hairline',
  style,
}: EditorialTopBarProps) {
  return (
    <View
      style={[
        {
          height: layout.topBarHeight,
          paddingLeft: onBack ? spacing.sm : spacing.screen,
          paddingRight: spacing.screen,
          backgroundColor: colors.bgPrimary,
          borderBottomWidth: layout.borderWidth,
          borderBottomColor:
            borderVariant === 'strong'
              ? colors.borderStrong
              : colors.borderHairline,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        style,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minWidth: center ? 84 : 48,
        }}
      >
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack}
            hitSlop={{ top: 4, bottom: 4, left: 8, right: 8 }}
            style={({ pressed }) => ({
              minHeight: layout.touchMin,
              minWidth: layout.touchMin,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Ionicons name="arrow-back" size={20} color={colors.inkPrimary} />
          </Pressable>
        ) : left ? (
          left
        ) : title ? (
          <EditorialText accessibilityRole="header" variant="h2" numberOfLines={1}>
            {title}
          </EditorialText>
        ) : null}
      </View>

      {center ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {center}
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          minWidth: center ? 84 : 48,
        }}
      >
        {right}
      </View>
    </View>
  );
}
