import { colors, layout } from '@/theme/tokens';
import { useSyncExternalStore } from 'react';
import { useWindowDimensions, View } from 'react-native';
import {
  SafeAreaView,
  type Edge,
  type NativeSafeAreaViewProps,
} from 'react-native-safe-area-context';

export const DESKTOP_BREAKPOINT = 720;
export const EDITORIAL_SHEET_MAX_WIDTH = 680;

const emptySubscribe = () => () => {};

export function useIsWideViewport(): boolean {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const { width } = useWindowDimensions();
  return isClient && width >= DESKTOP_BREAKPOINT;
}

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
  const isWideViewport = useIsWideViewport();

  return (
    <SafeAreaView
      edges={edges}
      className={className}
      style={[
        {
          flex: 1,
          backgroundColor: isWideViewport ? colors.bgRecessed : colors.bgPrimary,
          alignItems: isWideViewport ? 'center' : 'stretch',
        },
        style,
      ]}
      {...props}
    >
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: isWideViewport ? EDITORIAL_SHEET_MAX_WIDTH : undefined,
          backgroundColor: colors.bgPrimary,
          borderLeftWidth: isWideViewport ? layout.borderWidth : 0,
          borderRightWidth: isWideViewport ? layout.borderWidth : 0,
          borderLeftColor: colors.borderHairline,
          borderRightColor: colors.borderHairline,
        }}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}
