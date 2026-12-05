import { Text, View } from 'react-native';
import { colors, fonts, layout, radius, spacing } from '@/theme/tokens';

interface BadgeProps {
  label: string;
  color?: string;
}

export default function Badge({ label, color }: BadgeProps) {
  return (
    <View
      style={{
        borderRadius: radius.sharp,
        borderWidth: layout.borderWidth,
        borderColor: color ?? colors.borderHairline,
        backgroundColor: colors.bgSubtle,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
      }}
    >
      <Text
        style={{
          fontFamily: fonts.bodyMedium,
          fontSize: 12,
          color: color ?? colors.inkPrimary,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
