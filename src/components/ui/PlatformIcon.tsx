import { colors, radius } from '@/theme/tokens';
import type { PlatformId } from '@/types/global.types';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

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

export function GoogleMark({
  size = 18,
  color = colors.inkPrimary,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.49-1.73 4.37-5.27 4.37-3.17 0-5.76-2.63-5.76-5.89s2.59-5.89 5.76-5.89c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.09 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.22 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.62-3.64 8.62-8.77 0-.59-.06-1.04-.14-1.48l.7-.45z"
        fill={color}
      />
    </Svg>
  );
}

function PlatformVector({
  platformId,
  size,
  color,
}: {
  platformId: PlatformId;
  size: number;
  color: string;
}) {
  switch (platformId) {
    case 'instagram':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            stroke={color}
            strokeWidth="2"
          />
          <Circle cx="12" cy="12" r="4" stroke={color} strokeWidth="2" />
          <Circle cx="17.5" cy="6.5" r="1.25" fill={color} />
        </Svg>
      );
    case 'facebook':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M14.5 21v-8h2.7l.4-3h-3.1V8.1c0-.87.24-1.46 1.5-1.46h1.6V3.96C17.32 3.92 16.36 3.84 15.26 3.84c-2.32 0-3.9 1.41-3.9 4.01V10H8.7v3h2.66v8h3.14z"
            fill={color}
          />
        </Svg>
      );
    case 'youtube':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.28 5 12 5 12 5s-6.28 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.72 19 12 19 12 19s6.28 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.4-4.8z"
            stroke={color}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <Path d="M10 9.2L15.2 12 10 14.8V9.2z" fill={color} />
        </Svg>
      );
    case 'tiktok':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path
            d="M14.6 4v10.2a3.6 3.6 0 1 1-2.6-3.46V8.1a6.2 6.2 0 1 0 5.2 6.1V9.3a6.5 6.5 0 0 0 3.8 1.2V7.9a3.9 3.9 0 0 1-3.8-3.9h-2.6z"
            fill={color}
          />
        </Svg>
      );
  }
}

export default function PlatformIcon({
  platformId,
  size = 18,
  boxSize,
  color,
  variant = 'icon',
  style,
}: PlatformIconProps) {
  const iconTint = color ?? colors.inkPrimary;

  if (variant === 'badge') {
    const dimension = boxSize ?? Math.round(size * 1.8);
    const innerSize = Math.round(dimension * 0.52);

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
        <PlatformVector
          platformId={platformId}
          size={innerSize}
          color={colors.bgPrimary}
        />
      </View>
    );
  }

  return (
    <View style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
      <PlatformVector platformId={platformId} size={size} color={iconTint} />
    </View>
  );
}

export { BRAND_COLORS };
