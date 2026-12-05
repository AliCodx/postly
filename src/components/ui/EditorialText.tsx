import { Platform, Text, type TextProps } from 'react-native';
import { typography, type TypographyVariant } from '@/theme/tokens';

export interface EditorialTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
}

export default function EditorialText({
  variant = 'body',
  color,
  style,
  ...props
}: EditorialTextProps) {
  return (
    <Text
      style={[
        typography[variant],
        Platform.OS === 'android' ? { includeFontPadding: false } : undefined,
        color ? { color } : undefined,
        style,
      ]}
      {...props}
    />
  );
}
