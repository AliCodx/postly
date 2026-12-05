import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import EditorialText from '@/components/ui/EditorialText';
import { colors, layout, radius, spacing } from '@/theme/tokens';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface HairlineSegmentedBarProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

export default function HairlineSegmentedBar<T extends string>({
  options,
  value,
  onChange,
  style,
}: HairlineSegmentedBarProps<T>) {
  const innerRadius = Math.max(radius.sharp - 1, 0);

  return (
    <View
      accessibilityRole="tablist"
      style={[
        {
          flexDirection: 'row',
          minHeight: layout.touchMin,
          borderWidth: layout.borderWidth,
          borderColor: colors.borderStrong,
          borderRadius: radius.sharp,
          backgroundColor: colors.bgPrimary,
        },
        style,
      ]}
    >
      {options.map((option, index) => {
        const isActive = option.value === value;
        const isFirst = index === 0;
        const isLast = index === options.length - 1;
        const hasRightDivider = index < options.length - 1;

        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected: isActive }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: layout.touchMin - 2,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
              paddingHorizontal: spacing.sm,
              borderTopLeftRadius: isFirst ? innerRadius : 0,
              borderBottomLeftRadius: isFirst ? innerRadius : 0,
              borderTopRightRadius: isLast ? innerRadius : 0,
              borderBottomRightRadius: isLast ? innerRadius : 0,
              backgroundColor: isActive
                ? colors.inkPrimary
                : pressed
                  ? colors.bgSubtle
                  : colors.bgPrimary,
              borderRightWidth: hasRightDivider ? layout.borderWidth : 0,
              borderRightColor: colors.borderStrong,
            })}
          >
            <EditorialText
              variant="label"
              numberOfLines={1}
              color={isActive ? colors.bgPrimary : colors.inkPrimary}
            >
              {option.label}
            </EditorialText>
            {typeof option.count === 'number' && (
              <EditorialText
                variant="mono"
                color={isActive ? colors.bgPrimary : colors.inkMuted}
              >
                {option.count}
              </EditorialText>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
