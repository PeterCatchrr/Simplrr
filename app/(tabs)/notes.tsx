import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Platform,
  FlatList,
  Alert,
  ActivityIndicator,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
import Colors from "@/constants/colors";
import { getApiUrl } from "@/lib/query-client";
import { ScreenBackground } from "@/components/ScreenBackground";

export default function NotesScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { projects, addTask } = useData();

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [showListPicker, setShowListPicker] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  const startPulse = () => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    pulseLoop.current.start();
  };

  const stopPulse = () => {
    pulseLoop.current?.stop();
    pulseAnim.setValue(1);
  };

  const startRecording = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission needed", "Microphone access is required to record voice notes.");
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      startPulse();
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch (err) {
      console.error("Failed to start recording:", err);
      Alert.alert("Error", "Could not start recording. Please try again.");
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;

    try {
      setIsRecording(false);
      stopPulse();
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      await recordingRef.current.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (!uri) {
        Alert.alert("Error", "No recording found.");
        return;
      }

      setIsTranscribing(true);

      let base64Audio: string;
      if (Platform.OS === "web") {
        const response = await fetch(uri);
        const blob = await response.blob();
        base64Audio = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result.split(",")[1]);
          };
          reader.readAsDataURL(blob);
        });
      } else {
        base64Audio = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
      }

      const apiUrl = getApiUrl();
      const url = new URL("/api/transcribe", apiUrl);
      const res = await fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: base64Audio }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Transcription failed");
      }

      const data = await res.json();
      setTranscript(data.transcript);
      setIsTranscribing(false);
      setShowListPicker(true);
    } catch (err: any) {
      console.error("Transcription error:", err);
      setIsTranscribing(false);
      Alert.alert("Transcription Failed", err.message || "Could not transcribe the recording.");
    }
  };

  const handleAddToList = async (projectId: string | null, projectName: string) => {
    if (!transcript) return;

    try {
      await addTask({
        title: transcript,
        projectId: projectId,
      });
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setShowListPicker(false);
      setTranscript(null);
      Alert.alert("Added", `Your note was added to ${projectName}.`);
    } catch (err) {
      Alert.alert("Error", "Could not add the task. Please try again.");
    }
  };

  const allLists = [
    { id: null, name: "Brain Dump" },
    ...projects.map((p) => ({ id: p.id, name: p.name })),
  ];

  return (
    <ScreenBackground>
    <View style={[styles.container, { paddingTop: topInset }]}>
      <Text style={[styles.screenTitle, { color: colors.text }]}>Notes</Text>

      <View style={styles.content}>
        {isTranscribing ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.accent} />
            <Text style={[styles.statusText, { color: colors.textSecondary }]}>
              Transcribing your voice note...
            </Text>
          </View>
        ) : transcript && !showListPicker ? (
          <View style={styles.center}>
            <Ionicons name="checkmark-circle" size={48} color={Colors.accent} />
            <Text style={[styles.transcriptText, { color: colors.text }]}>{transcript}</Text>
          </View>
        ) : !isRecording ? (
          <View style={styles.center}>
            <View style={[styles.micHint, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.03)" }]}>
              <Ionicons name="mic" size={32} color={colors.textSecondary} />
            </View>
            <Text style={[styles.hintText, { color: colors.textSecondary }]}>
              Tap the button to record a voice note
            </Text>
            <Text style={[styles.subHint, { color: colors.textSecondary }]}>
              It will be transcribed and you can add it to any list
            </Text>
          </View>
        ) : (
          <View style={styles.center}>
            <Animated.View style={[styles.recordingIndicator, { transform: [{ scale: pulseAnim }] }]}>
              <View style={styles.recordingDot} />
            </Animated.View>
            <Text style={[styles.recordingText, { color: "#FF3B30" }]}>Recording...</Text>
            <Text style={[styles.subHint, { color: colors.textSecondary }]}>
              Tap stop when you're done
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.bottomArea, { paddingBottom: bottomInset + 16 }]}>
        <Pressable
          onPress={isRecording ? stopRecording : startRecording}
          style={[
            styles.recordButton,
            { backgroundColor: isRecording ? "#FF3B30" : Colors.accent },
          ]}
          disabled={isTranscribing}
        >
          <Ionicons
            name={isRecording ? "stop" : "mic"}
            size={28}
            color="#fff"
          />
          <Text style={styles.recordButtonText}>
            {isRecording ? "Stop" : "Record"}
          </Text>
        </Pressable>
      </View>

      <Modal
        visible={showListPicker}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowListPicker(false);
          setTranscript(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.pickerSheet, {
            backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
            paddingBottom: bottomInset + 16,
          }]}>
            <View style={styles.pickerHandle} />
            <Text style={[styles.pickerTitle, { color: colors.text }]}>Add to list</Text>

            {transcript && (
              <View style={[styles.transcriptPreview, {
                backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.03)",
              }]}>
                <Text style={[styles.transcriptPreviewText, { color: colors.text }]} numberOfLines={3}>
                  "{transcript}"
                </Text>
              </View>
            )}

            <FlatList
              data={allLists}
              keyExtractor={(item) => item.id || "braindump"}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleAddToList(item.id, item.name)}
                  style={[styles.listOption, {
                    borderBottomColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                  }]}
                >
                  <Ionicons
                    name={item.id === null ? "flash" : "folder-outline"}
                    size={20}
                    color={item.id === null ? "#FF9500" : Colors.accent}
                  />
                  <Text style={[styles.listOptionText, { color: colors.text }]}>{item.name}</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
                </Pressable>
              )}
              style={styles.listOptions}
            />

            <Pressable
              onPress={() => {
                setShowListPicker(false);
                setTranscript(null);
              }}
              style={[styles.cancelButton, {
                backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
              }]}
            >
              <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
    </ScreenBackground>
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
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  center: {
    alignItems: "center",
    gap: 12,
  },
  micHint: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  hintText: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    textAlign: "center",
  },
  subHint: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
  },
  statusText: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    marginTop: 12,
  },
  recordingIndicator: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,59,48,0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  recordingDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FF3B30",
  },
  recordingText: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
  },
  transcriptText: {
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  bottomArea: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  recordButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 56,
    borderRadius: 16,
  },
  recordButtonText: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingHorizontal: 20,
    maxHeight: "70%",
  },
  pickerHandle: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(128,128,128,0.3)",
    alignSelf: "center",
    marginBottom: 16,
  },
  pickerTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    marginBottom: 12,
  },
  transcriptPreview: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  transcriptPreviewText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    fontStyle: "italic",
    lineHeight: 20,
  },
  listOptions: {
    maxHeight: 300,
  },
  listOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listOptionText: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
  },
  cancelButton: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
  },
  cancelText: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
  },
});
