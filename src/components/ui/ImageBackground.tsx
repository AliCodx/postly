import { View, StyleSheet, type ViewProps, type StyleProp } from 'react-native';
import { Image, type ImageProps, type ImageStyle } from 'expo-image';

interface ImageBackgroundProps extends ViewProps {
  source: ImageProps['source'];
  imageStyle?: StyleProp<ImageStyle>;
  contentFit?: ImageProps['contentFit'];
  children?: React.ReactNode;
}

/**
 * Modern drop-in replacement for React Native's deprecated ImageBackground component,
 * built using `expo-image` and an absolutely positioned View.
 */
export default function ImageBackground({
  source,
  style,
  imageStyle,
  contentFit = 'cover',
  children,
  ...props
}: ImageBackgroundProps) {
  return (
    <View style={style} {...props}>
      <Image
        source={source}
        style={[StyleSheet.absoluteFill, imageStyle]}
        contentFit={contentFit}
      />
      {children}
    </View>
  );
}
