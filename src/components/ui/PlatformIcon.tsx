import { colors, radius } from '@/theme/tokens';
import type { PlatformId } from '@/types/global.types';
import { FontAwesome6, Ionicons } from '@expo/vector-icons';
import { View, type StyleProp, type ViewStyle } from 'react-native';

interface PlatformIconProps {
  platformId: PlatformId;
  size?: number;
  boxSize?: number;
  color?: string;
  variant?: 'icon' | 'badge';
  style?: StyleProp<ViewStyle>;
}

const BRAND_COLORS: Record<PlatformId, string> = {
  youtube: colors.inkPrimary,
  instagram: colors.inkPrimary,
  facebook: colors.inkPrimary,
  tiktok: colors.inkPrimary,
};

export default function PlatformIcon({
  platformId,
  size = 18,
  boxSize,
  color,
  variant = 'icon',
  style,
}: PlatformIconProps) {
  const iconTint = color ?? colors.inkPrimary;

  const renderIcon = (iconSize: number, iconColor: string) => {
    switch (platformId) {
      case 'youtube':
        return <FontAwesome6 name="youtube" size={iconSize} color={iconColor} />;
      case 'instagram':
        return <FontAwesome6 name="instagram" size={iconSize} color={iconColor} />;
      case 'facebook':
        return <FontAwesome6 name="facebook" size={iconSize} color={iconColor} />;
      case 'tiktok':
        return <FontAwesome6 name="tiktok" size={iconSize} color={iconColor} />;
      default:
        return <Ionicons name="share-social-outline" size={iconSize} color={iconColor} />;
    }
  };

  if (variant === 'badge') {
    const dimension = boxSize ?? Math.round(size * 1.8);
    const innerSize = Math.round(dimension * 0.48);

    return (
      <View
        style={[
          {
            width: dimension,
            height: dimension,
            borderRadius: radius.sharp,
            backgroundColor: colors.inkPrimary,
            alignItems: 'center',
            justifyContent: 'center',
          },
          style,
        ]}
      >
        {renderIcon(innerSize, colors.bgPrimary)}
      </View>
    );
  }

  return (
    <View style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      {renderIcon(size, iconTint)}
    </View>
  );
}

export { BRAND_COLORS };
