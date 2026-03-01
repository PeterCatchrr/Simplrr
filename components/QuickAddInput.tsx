import React, { useState, useRef } from "react";
import { View, TextInput, StyleSheet, Pressable, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/hooks/useTheme";

interface QuickAddInputProps {
  placeholder?: string;
  onAdd: (text: string) => void;
}

export function QuickAddInput({ placeholder = "Add a task...", onAdd }: QuickAddInputProps) {
  const [text, setText] = useState("");
  const inputRef = useRef<TextInput>(null);
  const { colors, accent, isDark } = useTheme();

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onAdd(trimmed);
    setText("");
    inputRef.current?.focus();
  };

  return (
    <View style={[styles.container, {
      backgroundColor: isDark ? "rgba(0,0,0,0.4)" : "rgba(255,255,255,0.9)",
      shadowColor: isDark ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.08)",
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 1,
      shadowRadius: 8,
      elevation: 4,
    }]}>
      <View style={[styles.inputRow, {
        backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)",
        borderColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)",
        shadowColor: isDark ? "rgba(0,0,0,0.3)" : "rgba(0,0,0,0.06)",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 10,
        elevation: 3,
      }]}>
        <Ionicons name="add" size={20} color={accent} style={styles.icon} />
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={isDark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)"}
          value={text}
          onChangeText={setText}
          onSubmitEditing={handleSubmit}
          returnKeyType="done"
          blurOnSubmit={false}
        />
        {text.trim().length > 0 && (
          <Pressable
            onPress={handleSubmit}
            style={[styles.sendButton, { backgroundColor: accent }]}
            hitSlop={8}
          >
            <Ionicons name="arrow-up" size={16} color="#fff" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === "web" ? 44 : 10,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 28,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    height: 48,
    letterSpacing: -0.2,
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
});
