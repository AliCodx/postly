import { colors } from '@/theme/tokens';
import {
    SafeAreaView,
    type Edge,
    type NativeSafeAreaViewProps,
} from 'react-native-safe-area-context';

interface ScreenWrapperProps extends NativeSafeAreaViewProps {
  children: React.ReactNode;
  className?: string;
  edges?: Edge[];
}

export default function ScreenWrapper({
  children,
  className,
  edges = ['top', 'left', 'right'],
  style,
  ...props
}: ScreenWrapperProps) {
  return (
    <SafeAreaView
      edges={edges}
      className={className}
      style={[{ flex: 1, backgroundColor: colors.bgPrimary }, style]}
      {...props}
    >
      {children}
    </SafeAreaView>
  );
}
