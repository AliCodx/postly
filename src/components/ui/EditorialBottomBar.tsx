import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import type { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import EditorialText from '@/components/ui/EditorialText';
import {
  EDITORIAL_SHEET_MAX_WIDTH,
  useIsWideViewport,
} from '@/components/ui/ScreenWrapper';
import { colors, fonts, layout, spacing } from '@/theme/tokens';

type BottomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

type IoniconName = ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<string, { active: IoniconName; inactive: IoniconName }> = {
  index: { active: 'create', inactive: 'create-outline' },
  connections: { active: 'link', inactive: 'link-outline' },
  history: { active: 'time', inactive: 'time-outline' },
  profile: { active: 'person', inactive: 'person-outline' },
};

export default function EditorialBottomBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const isWideViewport = useIsWideViewport();
  const bottomInset = Math.max(insets.bottom, 6);

  return (
    <View
      style={{
        backgroundColor: isWideViewport ? colors.bgRecessed : colors.bgPrimary,
        alignItems: isWideViewport ? 'center' : 'stretch',
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: isWideViewport ? EDITORIAL_SHEET_MAX_WIDTH : undefined,
          backgroundColor: colors.bgPrimary,
          borderTopWidth: layout.borderWidth,
          borderTopColor: colors.borderHairline,
          borderLeftWidth: isWideViewport ? layout.borderWidth : 0,
          borderRightWidth: isWideViewport ? layout.borderWidth : 0,
          borderLeftColor: colors.borderHairline,
          borderRightColor: colors.borderHairline,
          paddingBottom: bottomInset,
        }}
      >
        <View
          accessibilityRole="tablist"
          style={{
            height: layout.bottomBarHeight,
            flexDirection: 'row',
            alignItems: 'stretch',
          }}
        >
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : typeof options.title === 'string'
                  ? options.title
                  : route.name;

            const iconSet = TAB_ICONS[route.name] ?? {
              active: 'ellipse',
              inactive: 'ellipse-outline',
            };

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            const tintColor = isFocused ? colors.accent : colors.inkMuted;

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                testID={options.tabBarButtonTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: layout.touchMin,
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  backgroundColor: pressed ? colors.bgSubtle : colors.bgPrimary,
                })}
              >
                {/* Crisp 2px Burnt Orange active top indicator */}
                <View
                  style={{
                    height: 2,
                    width: '100%',
                    backgroundColor: isFocused ? colors.accent : 'transparent',
                  }}
                />
                <View
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: spacing.xs,
                  }}
                >
                  <Ionicons
                    name={isFocused ? iconSet.active : iconSet.inactive}
                    size={20}
                    color={tintColor}
                  />
                  <EditorialText
                    variant="meta"
                    numberOfLines={1}
                    color={tintColor}
                    style={{
                      fontFamily: fonts.bodyMedium,
                      fontSize: 12,
                      lineHeight: 16,
                    }}
                  >
                    {label}
                  </EditorialText>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
