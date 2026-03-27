import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { NativeTabs, Icon, Label } from "expo-router/unstable-native-tabs";
import { Ionicons } from "@expo/vector-icons";
import { Platform, StyleSheet, View, Image, Pressable, Animated } from "react-native";
import React, { useRef, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import Colors from "@/constants/colors";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";

function NativeTabLayout() {
  return (
    <NativeTabs initialRouteName="projects">
      <NativeTabs.Trigger name="projects">
        <Icon sf={{ default: "list.bullet", selected: "list.bullet" }} md="list" />
        <Label>Lists</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: "star", selected: "star.fill" }} md="today" />
        <Label>Today</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="notes">
        <Icon sf={{ default: "doc.text", selected: "doc.text.fill" }} md="description" />
        <Label>Notes</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <Icon sf={{ default: "person.circle", selected: "person.circle.fill" }} md="person" />
        <Label>Profile</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function ProfileTabIcon({ color, focused }: { color: string; focused: boolean }) {
  const { profile } = useData();

  if (profile?.photoUri) {
    return (
      <View style={[tabStyles.profileIconWrap, focused && { borderColor: Colors.accent, borderWidth: 2 }]}>
        <Image source={{ uri: profile.photoUri }} style={tabStyles.profileIcon} />
      </View>
    );
  }

  return (
    <Ionicons
      name={focused ? "person-circle" : "person-circle-outline"}
      size={30}
      color={color}
    />
  );
}

const VISIBLE_TABS = ["projects", "index", "notes", "settings"];
const DOT_SIZE = 5;
const TAB_BAR_HEIGHT = 56;

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { isDark, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const bottomPad = isWeb ? 34 : insets.bottom;

  const visibleRoutes = state.routes.filter((r) => VISIBLE_TABS.includes(r.name));
  const activeVisibleIndex = visibleRoutes.findIndex((r) => r.key === state.routes[state.index]?.key);
  const currentIdx = activeVisibleIndex >= 0 ? activeVisibleIndex : 0;

  const slideAnim = useRef(new Animated.Value(0)).current;
  const [barWidth, setBarWidth] = useState(0);
  const tabCount = visibleRoutes.length;

  useEffect(() => {
    if (barWidth <= 0) return;
    const tabW = barWidth / tabCount;
    const target = tabW * currentIdx + tabW / 2 - DOT_SIZE / 2;
    Animated.spring(slideAnim, {
      toValue: target,
      damping: 18,
      stiffness: 160,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [currentIdx, barWidth, tabCount]);

  const scaleAnims = useRef(visibleRoutes.map(() => new Animated.Value(1))).current;

  const handlePress = (routeKey: string, routeName: string, idx: number) => {
    const event = navigation.emit({ type: "tabPress", target: routeKey, canPreventDefault: true });
    if (!event.defaultPrevented) {
      navigation.navigate(routeName);
    }
    Animated.sequence([
      Animated.spring(scaleAnims[idx], { toValue: 0.92, damping: 14, stiffness: 300, useNativeDriver: true }),
      Animated.spring(scaleAnims[idx], { toValue: 1, damping: 10, stiffness: 200, useNativeDriver: true }),
    ]).start();
  };

  const dotColor = Colors.accent;

  return (
    <View
      style={[customTabStyles.container, { paddingBottom: bottomPad }]}
      onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          customTabStyles.dotIndicator,
          {
            backgroundColor: dotColor,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      />

      <View style={customTabStyles.tabRow}>
        {visibleRoutes.map((route, idx) => {
          const isFocused = idx === currentIdx;
          const inactiveColor = isDark ? "rgba(255,255,255,0.82)" : "rgba(40,40,50,0.80)";
          const starYellow = "#FFB800";

          let tintColor: string;
          let labelColor: string;
          if (route.name === "index") {
            tintColor = isFocused ? starYellow : inactiveColor;
            labelColor = isFocused ? Colors.accent : inactiveColor;
          } else {
            tintColor = isFocused ? Colors.accent : inactiveColor;
            labelColor = isFocused ? Colors.accent : inactiveColor;
          }

          let icon;
          if (route.name === "projects") {
            icon = <Ionicons name={isFocused ? "list" : "list-outline"} size={26} color={tintColor} />;
          } else if (route.name === "index") {
            icon = <Ionicons name={isFocused ? "star" : "star-outline"} size={26} color={tintColor} />;
          } else if (route.name === "notes") {
            icon = <Ionicons name={isFocused ? "document-text" : "document-text-outline"} size={24} color={tintColor} />;
          } else if (route.name === "settings") {
            icon = <ProfileTabIcon color={tintColor} focused={isFocused} />;
          }

          const labelMap: Record<string, string> = { projects: "Lists", index: "Today", notes: "Notes", settings: "Profile" };
          const label = labelMap[route.name] || route.name;

          const pillBg = isDark
            ? "rgba(255,255,255,0.11)"
            : "rgba(255,255,255,0.76)";
          const pillBorder = isDark
            ? "rgba(255,255,255,0.08)"
            : "rgba(255,255,255,0.60)";

          return (
            <Pressable
              key={route.key}
              style={customTabStyles.tab}
              onPress={() => handlePress(route.key, route.name, idx)}
            >
              <Animated.View
                style={[
                  customTabStyles.pill,
                  {
                    backgroundColor: pillBg,
                    borderColor: pillBorder,
                    transform: [{ scale: scaleAnims[idx] }],
                  },
                ]}
              >
                {icon}
                <Animated.Text style={[customTabStyles.label, { color: labelColor }]}>
                  {label}
                </Animated.Text>
              </Animated.View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const customTabStyles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "transparent",
  },
  dotIndicator: {
    position: "absolute",
    top: 4,
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    zIndex: 1,
  },
  tabRow: {
    flexDirection: "row",
    height: TAB_BAR_HEIGHT,
    alignItems: "center",
    paddingHorizontal: 6,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
  },
  pill: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    minWidth: 60,
  },
  label: {
    fontSize: 10,
    fontFamily: "Outfit_500Medium",
    letterSpacing: 0.1,
  },
});

const tabStyles = StyleSheet.create({
  profileIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  profileIcon: {
    width: "100%",
    height: "100%",
    borderRadius: 14,
  },
});

function ClassicTabLayout() {
  const { isDark, colors } = useTheme();

  return (
    <Tabs
      initialRouteName="projects"
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.text,
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen
        name="projects"
        options={{
          title: "Lists",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          title: "Notes",
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Profile",
          headerShown: false,
        }}
      />
    </Tabs>
  );
}

export default function TabLayout() {
  return <ClassicTabLayout />;
}
