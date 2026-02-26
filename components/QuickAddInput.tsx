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
  const { colors, accent } = useTheme();

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onAdd(trimmed);
    setText("");
    inputRef.current?.focus();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <View style={[styles.inputRow, { backgroundColor: colors.surfaceSecondary }]}>
        <Ionicons name="add" size={22} color={accent} style={styles.icon} />
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: colors.text }]}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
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
            <Ionicons name="arrow-up" size={18} color="#fff" />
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
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    height: 46,
  },
  sendButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
});
