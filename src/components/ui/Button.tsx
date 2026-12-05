import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import EditorialOutlineButton from '@/components/ui/EditorialOutlineButton';
import EditorialPrimaryButton from '@/components/ui/EditorialPrimaryButton';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  variant?: 'primary' | 'outline';
  style?: StyleProp<ViewStyle>;
}

export default function Button({
  title,
  variant = 'primary',
  style,
  ...props
}: ButtonProps) {
  if (variant === 'outline') {
    return <EditorialOutlineButton title={title} style={style} {...props} />;
  }
  return <EditorialPrimaryButton title={title} style={style} {...props} />;
}
