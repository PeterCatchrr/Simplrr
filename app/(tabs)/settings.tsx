import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  Switch,
  Image,
  Modal,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import { ScreenBackground, APP_BG_OPTIONS, getAppBgImage } from "@/components/ScreenBackground";

export default function ProfileScreen() {
  const { colors, accent, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, updateProfile, getSetting, setSetting, exportAllData, resetAllData, clearAllData, signOut } = useData();
  const [addNewOnTop, setAddNewOnTop] = useState(true);
  const [completionHaptics, setCompletionHaptics] = useState(true);
  const [showUpcoming, setShowUpcoming] = useState(true);
  const [showLogbook, setShowLogbook] = useState(false);
  const [appBg, setAppBg] = useState("snow");
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  useEffect(() => {
    getSetting("addNewOnTop").then((v) => { if (v === "false") setAddNewOnTop(false); });
    getSetting("completionHaptics").then((v) => { if (v === "false") setCompletionHaptics(false); });
    getSetting("showUpcoming").then((v) => { if (v === "false") setShowUpcoming(false); });
    getSetting("showLogbook").then((v) => { if (v === "true") setShowLogbook(true); });
    getSetting("appBackground").then((v) => { if (v) setAppBg(v); });
  }, [getSetting]);

  const handleToggle = useCallback(async (key: string, value: boolean, setter: (v: boolean) => void) => {
    Haptics.selectionAsync();
    setter(value);
    await setSetting(key, value.toString());
  }, [setSetting]);

  const handlePickPhoto = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      await updateProfile({ photoUri: result.assets[0].uri });
    }
  }, [updateProfile]);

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

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const memberSince = profile ? new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "";

  return (
    <ScreenBackground>
    <ScrollView
      style={[styles.container, { backgroundColor: "transparent" }]}
      contentContainerStyle={{ paddingTop: topInset, paddingBottom: Platform.OS === "web" ? 84 : 100 }}
    >
      <View style={styles.profileSection}>
        <Pressable onPress={handlePickPhoto} style={styles.avatarContainer}>
          {profile?.photoUri ? (
            <Image source={{ uri: profile.photoUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: colors.surface }]}>
              <Ionicons name="person" size={40} color={colors.textSecondary} />
            </View>
          )}
          <View style={[styles.editBadge, { backgroundColor: accent }]}>
            <Feather name="camera" size={12} color="#fff" />
          </View>
        </Pressable>
        <Text style={[styles.profileName, { color: colors.text }]}>
          {profile?.name || "Simplrr User"}
        </Text>
        {memberSince ? (
          <Text style={[styles.memberSince, { color: colors.textSecondary }]}>
            Member since {memberSince}
          </Text>
        ) : null}
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Appearance</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Feather name={isDark ? "moon" : "sun"} size={20} color={accent} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
          </View>
          <Switch
            value={isDark}
            onValueChange={handleToggleTheme}
            trackColor={{ false: colors.surfaceSecondary, true: accent }}
            thumbColor="#fff"
          />
        </View>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 }}>
          <Text style={[styles.settingLabel, { color: colors.text, marginBottom: 10 }]}>App Background</Text>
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
                      appBg === opt.key && { borderColor: accent, borderWidth: 3 },
                    ]}
                  >
                    <Feather name="slash" size={18} color={colors.textSecondary} />
                  </View>
                ) : (
                  <Image
                    source={getAppBgImage(opt.key)}
                    style={[
                      styles.bgThumb,
                      { borderColor: colors.border },
                      appBg === opt.key && { borderColor: accent, borderWidth: 3 },
                    ]}
                    resizeMode="cover"
                  />
                )}
                <Text style={[styles.bgThumbLabel, { color: colors.textSecondary }]}>{opt.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>General</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Feather name="arrow-up" size={20} color={accent} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Add New Tasks on Top</Text>
          </View>
          <Switch
            value={addNewOnTop}
            onValueChange={(v) => handleToggle("addNewOnTop", v, setAddNewOnTop)}
            trackColor={{ false: colors.surfaceSecondary, true: accent }}
            thumbColor="#fff"
          />
        </View>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="phone-portrait-outline" size={20} color={accent} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Play Completion Haptics</Text>
          </View>
          <Switch
            value={completionHaptics}
            onValueChange={(v) => handleToggle("completionHaptics", v, setCompletionHaptics)}
            trackColor={{ false: colors.surfaceSecondary, true: accent }}
            thumbColor="#fff"
          />
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Inspiration</Text>
        <Pressable style={styles.settingRow} onPress={handleToggleInspiration}>
          <View style={styles.settingLeft}>
            <Feather name={profile?.inspirationMode === "verse" ? "book-open" : "sunrise"} size={20} color={accent} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Daily Inspiration</Text>
          </View>
          <View style={styles.settingRight}>
            <Text style={[styles.settingValue, { color: colors.textSecondary }]}>
              {profile?.inspirationMode === "verse" ? "Bible Verses" : "Quotes"}
            </Text>
            <Feather name="chevron-right" size={18} color={colors.textSecondary} />
          </View>
        </Pressable>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Smart Lists</Text>
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="calendar-outline" size={20} color={colors.secondary} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Show Upcoming</Text>
          </View>
          <Switch
            value={showUpcoming}
            onValueChange={(v) => handleToggle("showUpcoming", v, setShowUpcoming)}
            trackColor={{ false: colors.surfaceSecondary, true: accent }}
            thumbColor="#fff"
          />
        </View>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <View style={styles.settingRow}>
          <View style={styles.settingLeft}>
            <Ionicons name="checkmark-done-outline" size={20} color={colors.success} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Show Logbook</Text>
          </View>
          <Switch
            value={showLogbook}
            onValueChange={(v) => handleToggle("showLogbook", v, setShowLogbook)}
            trackColor={{ false: colors.surfaceSecondary, true: accent }}
            thumbColor="#fff"
          />
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Data</Text>
        <Pressable style={styles.settingRow} onPress={handleExport}>
          <View style={styles.settingLeft}>
            <Feather name="download" size={20} color={accent} />
            <Text style={[styles.settingLabel, { color: accent }]}>Export Data</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textSecondary} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <Pressable style={styles.settingRow} onPress={handleLoadDemo}>
          <View style={styles.settingLeft}>
            <Ionicons name="flask" size={20} color={accent} />
            <Text style={[styles.settingLabel, { color: accent }]}>Load Demo Data</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textSecondary} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <Pressable style={styles.settingRow} onPress={handleReset}>
          <View style={styles.settingLeft}>
            <Feather name="refresh-cw" size={20} color={colors.destructive} />
            <Text style={[styles.settingLabel, { color: colors.destructive }]}>Reset All Data</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Pressable style={styles.settingRow} onPress={handleSignOut}>
          <View style={styles.settingLeft}>
            <Feather name="log-out" size={20} color={colors.destructive} />
            <Text style={[styles.settingLabel, { color: colors.destructive }]}>Sign Out</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>Simplrr v1.0.0</Text>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>Made with care</Text>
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
            style={[styles.signOutSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Feather name="log-out" size={32} color={colors.destructive} style={{ alignSelf: "center", marginBottom: 12 }} />
            <Text style={[styles.signOutTitle, { color: colors.text }]}>Sign Out?</Text>
            <Text style={[styles.signOutMessage, { color: colors.textSecondary }]}>
              You'll be taken back to the welcome screen. Your data will be kept.
            </Text>
            <Pressable
              style={[styles.signOutButton, { backgroundColor: colors.destructive }]}
              onPress={confirmSignOut}
            >
              <Text style={styles.signOutButtonText}>Sign Out</Text>
            </Pressable>
            <Pressable
              style={[styles.signOutCancel, { backgroundColor: colors.surfaceSecondary }]}
              onPress={() => setShowSignOutModal(false)}
            >
              <Text style={[styles.signOutCancelText, { color: colors.text }]}>Cancel</Text>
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
            style={[styles.signOutSheet, { backgroundColor: colors.surface }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Feather name="refresh-cw" size={32} color={colors.destructive} style={{ alignSelf: "center", marginBottom: 12 }} />
            <Text style={[styles.signOutTitle, { color: colors.text }]}>Reset Data</Text>
            <Text style={[styles.signOutMessage, { color: colors.textSecondary }]}>
              What would you like to do? This cannot be undone.
            </Text>
            <Pressable
              style={[styles.signOutButton, { backgroundColor: colors.destructive }]}
              onPress={confirmClear}
            >
              <Text style={styles.signOutButtonText}>Clear All Data</Text>
            </Pressable>
            <Pressable
              style={[styles.signOutButton, { backgroundColor: accent, marginTop: 8 }]}
              onPress={confirmDemoData}
            >
              <Text style={styles.signOutButtonText}>Setup Demo Data</Text>
            </Pressable>
            <Pressable
              style={[styles.signOutCancel, { backgroundColor: colors.surfaceSecondary, marginTop: 12 }]}
              onPress={() => setShowResetModal(false)}
            >
              <Text style={[styles.signOutCancelText, { color: colors.text }]}>Cancel</Text>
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
    paddingTop: 24,
    paddingBottom: 32,
  },
  avatarContainer: { position: "relative", marginBottom: 16 },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  editBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  profileName: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
  },
  memberSince: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    marginTop: 4,
  },
  section: {
    marginHorizontal: 16,
    borderRadius: 14,
    marginBottom: 20,
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 4,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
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
  settingLabel: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
  },
  settingValue: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 48,
  },
  footer: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 4,
  },
  footerText: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
  },
  bgOption: {
    alignItems: "center",
    marginRight: 12,
    width: 56,
  },
  bgThumb: {
    width: 48,
    height: 48,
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
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  signOutSheet: {
    borderRadius: 20,
    padding: 28,
    width: "80%",
    maxWidth: 320,
    alignItems: "center",
  },
  signOutTitle: {
    fontSize: 22,
    fontFamily: "Outfit_700Bold",
    marginBottom: 8,
  },
  signOutMessage: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  signOutButton: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  signOutButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
  signOutCancel: {
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  signOutCancelText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
});
