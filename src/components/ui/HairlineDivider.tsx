import { View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, layout } from '@/theme/tokens';

interface HairlineDividerProps {
  variant?: 'hairline' | 'strong';
  style?: StyleProp<ViewStyle>;
}

export default function HairlineDivider({
  variant = 'hairline',
  style,
}: HairlineDividerProps) {
  return (
    <View
      style={[
        {
          height: layout.borderWidth,
          width: '100%',
          backgroundColor:
            variant === 'strong' ? colors.borderStrong : colors.borderHairline,
        },
        style,
      ]}
    />
  );
}
