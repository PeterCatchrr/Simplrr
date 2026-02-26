import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  Share,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";

export default function SettingsScreen() {
  const { colors, accent, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { getSetting, setSetting, exportAllData, resetAllData } = useData();
  const [inspirationMode, setInspirationMode] = useState<"quote" | "verse">("quote");

  useEffect(() => {
    getSetting("inspirationMode").then((val) => {
      if (val === "verse") setInspirationMode("verse");
    });
  }, [getSetting]);

  const handleToggleMode = useCallback(async () => {
    Haptics.selectionAsync();
    const newMode = inspirationMode === "quote" ? "verse" : "quote";
    setInspirationMode(newMode);
    await setSetting("inspirationMode", newMode);
  }, [inspirationMode, setSetting]);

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
    Alert.alert(
      "Reset Data",
      "This will delete all your data and restore demo data. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await resetAllData();
            Alert.alert("Done", "Demo data has been restored.");
          },
        },
      ]
    );
  }, [resetAllData]);

  const topInset = Platform.OS === "web" ? 67 : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{
        paddingTop: topInset,
        paddingBottom: Platform.OS === "web" ? 84 : 100,
      }}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={[styles.pageHeader, { paddingTop: 8 }]}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>Settings</Text>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Inspiration</Text>
        <Pressable style={styles.settingRow} onPress={handleToggleMode}>
          <View style={styles.settingLeft}>
            <Feather name="sun" size={20} color={accent} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Default Mode</Text>
          </View>
          <View style={styles.settingRight}>
            <Text style={[styles.settingValue, { color: colors.textSecondary }]}>
              {inspirationMode === "quote" ? "Quote" : "Bible Verse"}
            </Text>
            <Feather name="chevron-right" size={18} color={colors.textSecondary} />
          </View>
        </Pressable>
      </View>

      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Data</Text>
        <Pressable style={styles.settingRow} onPress={handleExport}>
          <View style={styles.settingLeft}>
            <Feather name="download" size={20} color={accent} />
            <Text style={[styles.settingLabel, { color: colors.text }]}>Export Tasks as JSON</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textSecondary} />
        </Pressable>
        <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
        <Pressable style={styles.settingRow} onPress={handleReset}>
          <View style={styles.settingLeft}>
            <Feather name="refresh-cw" size={20} color={colors.destructive} />
            <Text style={[styles.settingLabel, { color: colors.destructive }]}>Reset Demo Data</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>Simplrr v1.0.0</Text>
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>Made with care</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pageHeader: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "700",
  },
  section: {
    marginHorizontal: 16,
    borderRadius: 14,
    marginBottom: 20,
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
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
  },
  settingRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  settingLabel: {
    fontSize: 16,
  },
  settingValue: {
    fontSize: 15,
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
  },
});
