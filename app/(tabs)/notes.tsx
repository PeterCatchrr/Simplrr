import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/hooks/useTheme";
import Colors from "@/constants/colors";

type NoteType = "church" | "lectures" | null;

export default function NotesScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [selectedType, setSelectedType] = useState<NoteType>(null);
  const [showPicker, setShowPicker] = useState(true);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSelect = (type: NoteType) => {
    setSelectedType(type);
    setShowPicker(false);
  };

  const handleBack = () => {
    setSelectedType(null);
    setShowPicker(true);
  };

  if (selectedType === "church") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topInset }]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={Colors.accent} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Church Notes</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.placeholder}>
          <Ionicons name="book" size={48} color={colors.textSecondary} />
          <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
            Church notes coming soon
          </Text>
        </View>
      </View>
    );
  }

  if (selectedType === "lectures") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topInset }]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={Colors.accent} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Lecture Notes</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.placeholder}>
          <Ionicons name="school" size={48} color={colors.textSecondary} />
          <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
            Lecture notes coming soon
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topInset }]}>
      <Text style={[styles.screenTitle, { color: colors.text }]}>Notes</Text>

      <Modal
        visible={showPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.pickerCard, {
            backgroundColor: isDark ? "rgba(30,30,30,0.97)" : "rgba(255,255,255,0.97)",
          }]}>
            <View style={[styles.pickerIconCircle, { backgroundColor: Colors.accent + "18", borderColor: Colors.accent }]}>
              <Ionicons name="document-text" size={34} color={Colors.accent} />
            </View>
            <Text style={[styles.pickerTitle, { color: colors.text }]}>What are you noting?</Text>
            <Text style={[styles.pickerSubtitle, { color: colors.textSecondary }]}>
              Choose a template to get started
            </Text>

            <View style={styles.optionRow}>
              <Pressable
                onPress={() => handleSelect("church")}
                style={[styles.optionButton, { backgroundColor: Colors.accent }]}
              >
                <Ionicons name="book" size={22} color="#fff" />
                <Text style={styles.optionText}>Church</Text>
              </Pressable>

              <Pressable
                onPress={() => handleSelect("lectures")}
                style={[styles.optionButton, {
                  backgroundColor: "transparent",
                  borderWidth: 1.5,
                  borderColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.12)",
                }]}
              >
                <Ionicons name="school" size={22} color={colors.text} />
                <Text style={[styles.optionText, { color: colors.text }]}>Lectures</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.placeholder}>
        <Pressable onPress={() => setShowPicker(true)} style={[styles.openPickerBtn, { backgroundColor: Colors.accent }]}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.openPickerText}>New Note</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  screenTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
  },
  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  placeholderText: {
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
  },
  pickerCard: {
    marginHorizontal: 28,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    maxWidth: 380,
    width: "90%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  pickerIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
    borderWidth: 2.5,
  },
  pickerTitle: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
    textAlign: "center",
    marginBottom: 8,
  },
  pickerSubtitle: {
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 24,
  },
  optionRow: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  optionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 14,
  },
  optionText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
  },
  openPickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  openPickerText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
  },
});
