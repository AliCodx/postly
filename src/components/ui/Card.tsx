import { View, type ViewProps } from 'react-native';
import { colors, layout, radius, spacing } from '@/theme/tokens';

interface CardProps extends ViewProps {
  children: React.ReactNode;
}

export default function Card({ children, style, ...props }: CardProps) {
  return (
    <View
      style={[
        {
          borderRadius: radius.sharp,
          borderWidth: layout.borderWidth,
          borderColor: colors.borderHairline,
          backgroundColor: colors.bgPrimary,
          padding: spacing.base,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
}
