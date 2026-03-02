import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  Image,
  Modal,
  TextInput,
  Animated as RNAnimated,
  PanResponder,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, interpolateColor, FadeIn } from "react-native-reanimated";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { ScreenBackground, APP_BG_OPTIONS, getAppBgImage, isSolidBg, BG_SOLID_COLORS } from "@/components/ScreenBackground";
import { deleteAccount, clearSyncEmail } from "@/lib/sync";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function CustomSwitch({ value, onValueChange, trackColorOn, thumbColorOn = "#FFFFFF", isDark }: {
  value: boolean;
  onValueChange: (v: boolean) => void;
  trackColorOn: string;
  thumbColorOn?: string;
  isDark: boolean;
}) {
  const TRACK_W = 42;
  const TRACK_H = 24;
  const THUMB_SIZE = 20;
  const TRAVEL = TRACK_W - THUMB_SIZE - 4;
  const offset = useSharedValue(value ? TRAVEL : 0);
  const trackBg = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    offset.value = withSpring(value ? TRAVEL : 0, { damping: 18, stiffness: 220 });
    trackBg.value = withTiming(value ? 1 : 0, { duration: 180 });
  }, [value]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }));

  const offColor = isDark ? "#3A3A3C" : "#D1D1D6";
  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(trackBg.value, [0, 1], [offColor, trackColorOn]),
  }));

  return (
    <Pressable onPress={() => onValueChange(!value)} hitSlop={8}>
      <Animated.View style={[{ width: TRACK_W, height: TRACK_H, borderRadius: TRACK_H / 2, padding: 2, justifyContent: "center" }, trackStyle]}>
        <Animated.View style={[{
          width: THUMB_SIZE,
          height: THUMB_SIZE,
          borderRadius: THUMB_SIZE / 2,
          backgroundColor: value ? thumbColorOn : "#fff",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.15,
          shadowRadius: 1.5,
          elevation: 2,
        }, thumbStyle]} />
      </Animated.View>
    </Pressable>
  );
}

function OpacitySlider({
  value,
  onComplete,
  accent,
  colors,
  isDark,
}: {
  value: number;
  onComplete: (v: number) => void;
  accent: string;
  colors: any;
  isDark: boolean;
}) {
  const THUMB = 28;
  const MIN = 0.35;
  const MAX = 0.55;
  const trackWidthRef = useRef(0);
  const thumbStartRef = useRef(0);
  const thumbPosRef = useRef(0);
  const [displayValue, setDisplayValue] = useState(value);
  const thumbAnim = useRef(new RNAnimated.Value(0)).current;

  const posFromValue = (v: number, w: number) => {
    const usable = w - THUMB;
    return usable > 0 ? ((v - MIN) / (MAX - MIN)) * usable : 0;
  };

  const valueFromPos = (pos: number) => {
    const usable = trackWidthRef.current - THUMB;
    return usable > 0 ? MIN + (pos / usable) * (MAX - MIN) : MIN;
  };

  const clampPos = (pos: number) => {
    const usable = trackWidthRef.current - THUMB;
    return Math.max(0, Math.min(pos, Math.max(0, usable)));
  };

  const applyPos = (pos: number) => {
    thumbAnim.setValue(pos);
    thumbPosRef.current = pos;
    setDisplayValue(valueFromPos(pos));
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: () => {
        thumbStartRef.current = thumbPosRef.current;
      },
      onPanResponderMove: (_, gs) => {
        applyPos(clampPos(thumbStartRef.current + gs.dx));
      },
      onPanResponderRelease: (_, gs) => {
        const pos = clampPos(thumbStartRef.current + gs.dx);
        thumbPosRef.current = pos;
        const rounded = Math.round(valueFromPos(pos) * 100) / 100;
        setDisplayValue(rounded);
        onComplete(rounded);
        Haptics.selectionAsync();
      },
      onPanResponderTerminate: () => {
        thumbAnim.setValue(thumbStartRef.current);
        thumbPosRef.current = thumbStartRef.current;
      },
    })
  ).current;

  const handleTrackPress = (e: any) => {
    const x = e.nativeEvent.locationX;
    const pos = clampPos(x - THUMB / 2);
    thumbPosRef.current = pos;
    thumbAnim.setValue(pos);
    const rounded = Math.round(valueFromPos(pos) * 100) / 100;
    setDisplayValue(rounded);
    onComplete(rounded);
    Haptics.selectionAsync();
  };

  const fillPercent = ((displayValue - MIN) / (MAX - MIN)) * 100;

  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
        <Text style={{ color: colors.textSecondary, fontSize: 12, fontFamily: "Outfit_500Medium" }}>
          Light
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 12, fontFamily: "Outfit_500Medium" }}>
          Dark
        </Text>
      </View>
      <Pressable
        onPress={handleTrackPress}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          trackWidthRef.current = w;
          const pos = posFromValue(value, w);
          thumbAnim.setValue(pos);
          thumbPosRef.current = pos;
        }}
        style={{ height: 44, justifyContent: "center" }}
      >
        <View
          style={{
            height: 4,
            borderRadius: 2,
            backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
            overflow: "hidden",
          }}
        >
          <View
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: `${fillPercent}%`,
              backgroundColor: accent,
              borderRadius: 2,
            }}
          />
        </View>
        <RNAnimated.View
          style={{
            position: "absolute",
            left: thumbAnim,
            width: THUMB,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            {...pan.panHandlers}
            style={{
              width: THUMB,
              height: THUMB,
              borderRadius: THUMB / 2,
              backgroundColor: accent,
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 4,
              elevation: 5,
            }}
          />
        </RNAnimated.View>
      </Pressable>
    </View>
  );
}

export default function ProfileScreen() {
  const { colors, accent, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, updateProfile, getSetting, setSetting, exportAllData, resetAllData, clearAllData, signOut } = useData();
  const [addNewOnTop, setAddNewOnTop] = useState(true);
  const [completionHaptics, setCompletionHaptics] = useState(true);
  const [showUpcoming, setShowUpcoming] = useState(true);
  const [showLogbook, setShowLogbook] = useState(false);
  const [appBg, setAppBg] = useState("mountain");
  const [bgOpacity, setBgOpacity] = useState(0.4);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);

  const avatarScale = useSharedValue(1);
  const avatarAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: avatarScale.value }],
  }));

  useEffect(() => {
    getSetting("addNewOnTop").then((v) => { if (v === "false") setAddNewOnTop(false); });
    getSetting("completionHaptics").then((v) => { if (v === "false") setCompletionHaptics(false); });
    getSetting("showUpcoming").then((v) => { if (v === "false") setShowUpcoming(false); });
    getSetting("showLogbook").then((v) => { if (v === "true") setShowLogbook(true); });
    getSetting("appBackground").then((v) => { if (v) setAppBg(v); });
    getSetting("bgOpacity").then((v) => { if (v) setBgOpacity(parseFloat(v)); });
  }, [getSetting]);

  const handleToggle = useCallback(async (key: string, value: boolean, setter: (v: boolean) => void) => {
    Haptics.selectionAsync();
    setter(value);
    await setSetting(key, value.toString());
  }, [setSetting]);

  const handlePickPhoto = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    avatarScale.value = withSpring(0.92, { damping: 15, stiffness: 300 });
    setTimeout(() => {
      avatarScale.value = withSpring(1, { damping: 12, stiffness: 200 });
    }, 150);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      await updateProfile({ photoUri: result.assets[0].uri });
    }
  }, [updateProfile, avatarScale]);

  const handleToggleInspiration = useCallback(async () => {
    Haptics.selectionAsync();
    if (!profile) return;
    const newMode = profile.inspirationMode === "quote" ? "verse" : "quote";
    await updateProfile({ inspirationMode: newMode });
  }, [profile, updateProfile]);

  const handleToggleTheme = useCallback(() => {
    Haptics.selectionAsync();
    toggleTheme();
  }, [toggleTheme]);

  const handleExport = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const data = await exportAllData();
    const jsonStr = JSON.stringify(data, null, 2);
    if (Platform.OS === "web") {
      try {
        await Clipboard.setStringAsync(jsonStr);
        Alert.alert("Copied", "Data copied to clipboard.");
      } catch {
        Alert.alert("Export", "Could not copy data.");
      }
    } else {
      try {
        await Share.share({ message: jsonStr, title: "Simplrr Data Export" });
      } catch {
        try {
          await Clipboard.setStringAsync(jsonStr);
          Alert.alert("Copied", "Data copied to clipboard.");
        } catch {
          Alert.alert("Export", "Could not export data.");
        }
      }
    }
  }, [exportAllData]);

  const handleReset = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowResetModal(true);
  }, []);

  const confirmClear = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await clearAllData();
    setShowResetModal(false);
  }, [clearAllData]);

  const confirmDemoData = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await resetAllData();
    setShowResetModal(false);
  }, [resetAllData]);

  const handleLoadDemo = useCallback(async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await resetAllData();
  }, [resetAllData]);

  const handleSignOut = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowSignOutModal(true);
  }, []);

  const confirmSignOut = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setShowSignOutModal(false);
    await signOut();
  }, [signOut]);

  const handleDeleteAccount = useCallback(() => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDeletePassword("");
    setShowDeleteAccountModal(true);
  }, []);

  const confirmDeleteAccount = useCallback(async () => {
    if (!deletePassword.trim()) {
      Alert.alert("Required", "Please enter your password to confirm.");
      return;
    }
    const email = profile?.email;
    if (!email) {
      Alert.alert("Error", "No email associated with this account.");
      return;
    }
    setDeleteLoading(true);
    try {
      await deleteAccount(email, deletePassword.trim());
      await clearSyncEmail();
      await clearAllData();
      setShowDeleteAccountModal(false);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await signOut();
    } catch (err: any) {
      Alert.alert("Delete Failed", err.message || "Could not delete account.");
    } finally {
      setDeleteLoading(false);
    }
  }, [deletePassword, profile, clearAllData, signOut]);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const memberSince = profile ? new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "";

  const sectionShadow = Platform.OS !== "web" ? {
    shadowColor: isDark ? "#000" : "#8E8E93",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: isDark ? 0.35 : 0.06,
    shadowRadius: 8,
    elevation: 2,
  } : {};

  const avatarShadow = Platform.OS !== "web" ? {
    shadowColor: isDark ? "#000" : accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.4 : 0.18,
    shadowRadius: 20,
    elevation: 8,
  } : {};

  const modalShadow = Platform.OS !== "web" ? {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 32,
    elevation: 12,
  } : {};

  return (
    <ScreenBackground>
    <ScrollView
      style={[styles.container, { backgroundColor: "transparent" }]}
      contentContainerStyle={{ paddingTop: topInset, paddingBottom: Platform.OS === "web" ? 84 : 100 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.profileSection}>
        <AnimatedPressable onPress={handlePickPhoto} style={[styles.avatarContainer, avatarAnimStyle, avatarShadow]}>
          {profile?.photoUri ? (
            <Image source={{ uri: profile.photoUri }} style={[styles.avatar, { borderColor: isDark ? colors.border : "#fff" }]} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.surface, borderColor: isDark ? colors.border : "#fff" }]}>
              <Ionicons name="person" size={38} color={colors.textSecondary} />
            </View>
          )}
          <View style={[styles.editBadge, { backgroundColor: accent }]}>
            <Feather name="camera" size={12} color="#fff" />
          </View>
        </AnimatedPressable>
        <Text style={[styles.profileName, { color: colors.text }]}>
          {profile?.name || "Simplrr User"}
        </Text>
        {profile?.email ? (
          <Text style={[styles.memberSince, { color: colors.textSecondary }]}>
            {profile.email}
          </Text>
        ) : null}
        {memberSince ? (
          <Text style={[styles.memberSince, { color: colors.textSecondary, marginTop: 2 }]}>
            Member since {memberSince}
          </Text>
        ) : null}
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }, sectionShadow]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Appearance</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: isDark ? "rgba(255,193,7,0.15)" : "rgba(255,193,7,0.12)" }]}>
              <Feather name={isDark ? "moon" : "sun"} size={17} color={isDark ? "#FFC107" : "#FF9500"} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
          </View>
          <CustomSwitch value={isDark} onValueChange={handleToggleTheme} trackColorOn="#7BA6E6" isDark={isDark} />
        </View>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 }}>
          <Text style={[styles.settingLabel, { color: colors.text, marginBottom: 8 }]}>App Background</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {APP_BG_OPTIONS.map((opt) => (
              <Pressable
                key={opt.key}
                style={styles.bgOption}
                onPress={async () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setAppBg(opt.key);
                  await setSetting("appBackground", opt.key);
                }}
              >
                {opt.key === "none" ? (
                  <View
                    style={[
                      styles.bgThumb,
                      { backgroundColor: colors.surfaceSecondary, borderColor: colors.border },
                      appBg === opt.key && { borderColor: accent, borderWidth: 2.5 },
                    ]}
                  >
                    <Feather name="slash" size={18} color={colors.textSecondary} />
                  </View>
                ) : isSolidBg(opt.key) ? (
                  <View
                    style={[
                      styles.bgThumb,
                      {
                        backgroundColor: isDark
                          ? BG_SOLID_COLORS[opt.key].dark
                          : BG_SOLID_COLORS[opt.key].light,
                        borderColor: colors.border,
                      },
                      appBg === opt.key && { borderColor: accent, borderWidth: 2.5 },
                    ]}
                  />
                ) : (
                  <Image
                    source={getAppBgImage(opt.key)}
                    style={[
                      styles.bgThumb,
                      { borderColor: colors.border },
                      appBg === opt.key && { borderColor: accent, borderWidth: 2.5 },
                    ]}
                    resizeMode="cover"
                  />
                )}
                <Text style={[styles.bgThumbLabel, { color: appBg === opt.key ? accent : colors.textSecondary }]}>{opt.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {!isSolidBg(appBg) && appBg !== "none" && (
            <>
              <View style={[styles.rowDivider, { backgroundColor: colors.border, marginTop: 4 }]} />
              <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 2 }}>
                <Text style={[styles.settingLabel, { color: colors.text, marginBottom: 4 }]}>Background Intensity</Text>
              </View>
              <OpacitySlider
                value={bgOpacity}
                onComplete={async (v) => {
                  setBgOpacity(v);
                  await setSetting("bgOpacity", v.toString());
                }}
                accent={accent}
                colors={colors}
                isDark={isDark}
              />
            </>
          )}
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }, sectionShadow]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>General</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(7,96,251,0.12)" }]}>
              <Feather name="arrow-up" size={17} color={accent} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Add New Tasks on Top</Text>
          </View>
          <CustomSwitch value={addNewOnTop} onValueChange={(v) => handleToggle("addNewOnTop", v, setAddNewOnTop)} trackColorOn="#7BA6E6" isDark={isDark} />
        </View>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(113,89,255,0.12)" }]}>
              <Ionicons name="phone-portrait-outline" size={17} color="#7159FF" />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Play Completion Haptics</Text>
          </View>
          <CustomSwitch value={completionHaptics} onValueChange={(v) => handleToggle("completionHaptics", v, setCompletionHaptics)} trackColorOn="#7BA6E6" isDark={isDark} />
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }, sectionShadow]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Inspiration</Text>
        <Pressable style={({ pressed }) => [styles.settingRow, pressed && styles.rowPressed]} onPress={handleToggleInspiration}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(255,149,0,0.12)" }]}>
              <Feather name={profile?.inspirationMode === "verse" ? "book-open" : "sunrise"} size={17} color="#FF9500" />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Daily Inspiration</Text>
          </View>
          <View style={styles.settingRight}>
            <Text style={[styles.settingValue, { color: colors.textSecondary }]}>
              {profile?.inspirationMode === "verse" ? "Bible Verses" : "Quotes"}
            </Text>
            <Feather name="chevron-right" size={16} color={colors.textSecondary} />
          </View>
        </Pressable>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }, sectionShadow]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Privacy</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(52,199,89,0.12)" }]}>
              <Feather name="phone" size={17} color="#34C759" />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Mobile</Text>
          </View>
          <View style={styles.settingRight}>
            <Text style={[styles.settingValue, { color: colors.textSecondary }]}>
              {profile?.mobile || "Not set"}
            </Text>
          </View>
        </View>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(7,96,251,0.12)" }]}>
              <Feather name="shield" size={17} color={accent} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Data Sync Consent</Text>
          </View>
          <CustomSwitch value={profile?.dataConsent ?? false} onValueChange={async (v) => {
              if (Platform.OS !== "web") Haptics.selectionAsync();
              await updateProfile({ dataConsent: v });
            }} trackColorOn="#7BA6E6" isDark={isDark} />
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }, sectionShadow]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Smart Lists</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(113,89,255,0.12)" }]}>
              <Ionicons name="calendar-outline" size={17} color="#7159FF" />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Show Upcoming</Text>
          </View>
          <CustomSwitch value={showUpcoming} onValueChange={(v) => handleToggle("showUpcoming", v, setShowUpcoming)} trackColorOn="#7BA6E6" isDark={isDark} />
        </View>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(52,199,89,0.12)" }]}>
              <Ionicons name="checkmark-done-outline" size={17} color={colors.success} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Show Logbook</Text>
          </View>
          <CustomSwitch value={showLogbook} onValueChange={(v) => handleToggle("showLogbook", v, setShowLogbook)} trackColorOn="#7BA6E6" isDark={isDark} />
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }, sectionShadow]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Data</Text>
        <Pressable style={({ pressed }) => [styles.settingRow, pressed && styles.rowPressed]} onPress={handleExport}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(7,96,251,0.12)" }]}>
              <Feather name="download" size={17} color={accent} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Export Data</Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.textSecondary} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <Pressable style={({ pressed }) => [styles.settingRow, pressed && styles.rowPressed]} onPress={handleLoadDemo}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(113,89,255,0.12)" }]}>
              <Ionicons name="flask" size={17} color="#7159FF" />
            </View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Load Demo Data</Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.textSecondary} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <Pressable style={({ pressed }) => [styles.settingRow, pressed && styles.rowPressed]} onPress={handleReset}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(255,93,57,0.12)" }]}>
              <Feather name="refresh-cw" size={17} color={colors.destructive} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.destructive }]}>Reset All Data</Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }, sectionShadow]}>
        <Pressable style={({ pressed }) => [styles.settingRow, pressed && styles.rowPressed]} onPress={handleSignOut}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(255,93,57,0.12)" }]}>
              <Feather name="log-out" size={17} color={colors.destructive} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.destructive }]}>Sign Out</Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.textSecondary} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <Pressable style={({ pressed }) => [styles.settingRow, pressed && styles.rowPressed]} onPress={handleDeleteAccount}>
          <View style={styles.settingLeft}>
            <View style={[styles.iconContainer, { backgroundColor: "rgba(255,93,57,0.12)" }]}>
              <Feather name="trash-2" size={17} color={colors.destructive} />
            </View>
            <Text style={[styles.settingLabel, { color: colors.destructive }]}>Delete Account</Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>Simplrr v1.0.0</Text>
        <Text style={[styles.footerSubtext, { color: colors.textSecondary }]}>Made with care</Text>
      </View>
    </ScrollView>
      <Modal
        visible={showSignOutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSignOutModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowSignOutModal(false)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: colors.surface }, modalShadow]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.modalIconCircle, { backgroundColor: "rgba(255,93,57,0.12)" }]}>
              <Feather name="log-out" size={28} color={colors.destructive} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Sign Out?</Text>
            <Text style={[styles.modalMessage, { color: colors.textSecondary }]}>
              You'll be taken back to the welcome screen. Your data will be kept.
            </Text>
            <Pressable
              style={({ pressed }) => [styles.modalPrimaryButton, { backgroundColor: colors.destructive, opacity: pressed ? 0.85 : 1 }]}
              onPress={confirmSignOut}
            >
              <Text style={styles.modalPrimaryButtonText}>Sign Out</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.modalSecondaryButton, { backgroundColor: colors.surfaceSecondary, opacity: pressed ? 0.7 : 1 }]}
              onPress={() => setShowSignOutModal(false)}
            >
              <Text style={[styles.modalSecondaryButtonText, { color: colors.text }]}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      <Modal
        visible={showResetModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowResetModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowResetModal(false)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: colors.surface }, modalShadow]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.modalIconCircle, { backgroundColor: "rgba(255,93,57,0.12)" }]}>
              <Feather name="refresh-cw" size={28} color={colors.destructive} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Reset Data</Text>
            <Text style={[styles.modalMessage, { color: colors.textSecondary }]}>
              What would you like to do? This cannot be undone.
            </Text>
            <Pressable
              style={({ pressed }) => [styles.modalPrimaryButton, { backgroundColor: colors.destructive, opacity: pressed ? 0.85 : 1 }]}
              onPress={confirmClear}
            >
              <Text style={styles.modalPrimaryButtonText}>Clear All Data</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.modalPrimaryButton, { backgroundColor: accent, marginTop: 0, opacity: pressed ? 0.85 : 1 }]}
              onPress={confirmDemoData}
            >
              <Text style={styles.modalPrimaryButtonText}>Setup Demo Data</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.modalSecondaryButton, { backgroundColor: colors.surfaceSecondary, opacity: pressed ? 0.7 : 1 }]}
              onPress={() => setShowResetModal(false)}
            >
              <Text style={[styles.modalSecondaryButtonText, { color: colors.text }]}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      <Modal
        visible={showDeleteAccountModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteAccountModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowDeleteAccountModal(false)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: colors.surface }, modalShadow]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={[styles.modalIconCircle, { backgroundColor: "rgba(255,93,57,0.12)" }]}>
              <Feather name="trash-2" size={28} color={colors.destructive} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Delete Account?</Text>
            <Text style={[styles.modalMessage, { color: colors.textSecondary }]}>
              This will permanently delete your account and all synced data from the server. This cannot be undone.
            </Text>
            <TextInput
              style={[styles.deletePasswordInput, {
                backgroundColor: colors.surfaceSecondary,
                color: colors.text,
                borderColor: colors.border,
              }]}
              placeholder="Enter your password to confirm"
              placeholderTextColor={colors.textSecondary}
              value={deletePassword}
              onChangeText={setDeletePassword}
              secureTextEntry
              returnKeyType="done"
            />
            <Pressable
              style={({ pressed }) => [styles.modalPrimaryButton, { backgroundColor: colors.destructive, opacity: pressed ? 0.85 : 1 }]}
              onPress={confirmDeleteAccount}
              disabled={deleteLoading}
            >
              <Text style={styles.modalPrimaryButtonText}>
                {deleteLoading ? "Deleting..." : "Delete Forever"}
              </Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.modalSecondaryButton, { backgroundColor: colors.surfaceSecondary, opacity: pressed ? 0.7 : 1 }]}
              onPress={() => setShowDeleteAccountModal(false)}
            >
              <Text style={[styles.modalSecondaryButtonText, { color: colors.text }]}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileSection: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 12,
  },
  avatarContainer: { position: "relative", marginBottom: 8 },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2.5,
  },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
  },
  editBadge: {
    position: "absolute",
    bottom: 1,
    right: 1,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: "#fff",
  },
  profileName: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
    letterSpacing: -0.3,
  },
  memberSince: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    marginTop: 4,
  },
  section: {
    marginHorizontal: 16,
    borderRadius: 16,
    marginBottom: 10,
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Outfit_700Bold",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 2,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 7,
    minHeight: 40,
  },
  rowPressed: {
    opacity: 0.55,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  settingRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconContainer: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  settingLabel: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    letterSpacing: -0.2,
  },
  settingValue: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 56,
  },
  footer: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 3,
  },
  footerText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
  },
  footerSubtext: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
  },
  bgOption: {
    alignItems: "center",
    marginRight: 10,
    width: 52,
  },
  bgThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  bgThumbLabel: {
    fontSize: 10,
    fontFamily: "Outfit_400Regular",
    marginTop: 4,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalSheet: {
    borderRadius: 28,
    padding: 32,
    width: "84%",
    maxWidth: 360,
    alignItems: "center",
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 21,
    fontFamily: "Outfit_700Bold",
    marginBottom: 8,
    letterSpacing: -0.4,
  },
  modalMessage: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 24,
  },
  modalPrimaryButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 10,
  },
  modalPrimaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    letterSpacing: -0.2,
  },
  modalSecondaryButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
  },
  modalSecondaryButtonText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    letterSpacing: -0.2,
  },
  deletePasswordInput: {
    width: "100%",
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    borderWidth: 1,
    marginBottom: 16,
  },
});
