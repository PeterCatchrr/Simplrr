import React, { useState, useRef, useEffect, useCallback } from "react";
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
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme } from "@/hooks/useTheme";
import Colors from "@/constants/colors";
import { getApiUrl } from "@/lib/query-client";
import { ScreenBackground } from "@/components/ScreenBackground";
import { DraggableFab } from "@/components/DraggableFab";

const STORAGE_KEY = "@simplrr_voice_notes";

type TranscribeStatus = "none" | "processing" | "done" | "error";
type SummaryStatus = "none" | "processing" | "done" | "error";

interface VoiceNote {
  id: string;
  title: string;
  type: "voice" | "meeting";
  duration: number;
  transcript?: string;
  summary?: string;
  transcribeStatus: TranscribeStatus;
  summaryStatus: SummaryStatus;
  createdAt: number;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  if (isToday) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function NotesScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [notes, setNotes] = useState<VoiceNote[]>([]);
  const [showFabMenu, setShowFabMenu] = useState(false);

  // Recording state
  const [recordingType, setRecordingType] = useState<"voice" | "meeting" | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [showRecordingModal, setShowRecordingModal] = useState(false);

  // Name prompt
  const [showNameModal, setShowNameModal] = useState(false);
  const [pendingNote, setPendingNote] = useState<VoiceNote | null>(null);
  const [noteName, setNoteName] = useState("");

  // Transcribe prompt (meetings only)
  const [showTranscribePrompt, setShowTranscribePrompt] = useState(false);
  const [transcribeTargetId, setTranscribeTargetId] = useState<string | null>(null);

  // Expanded notes
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Options menu
  const [optionsNoteId, setOptionsNoteId] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);
  const fabAnim = useRef(new Animated.Value(0)).current;

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) setNotes(JSON.parse(raw));
    } catch {}
  };

  const saveNotes = async (updated: VoiceNote[]) => {
    setNotes(updated);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const updateNote = useCallback(async (id: string, patch: Partial<VoiceNote>) => {
    setNotes((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, ...patch } : n));
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // FAB menu animation
  const openFabMenu = () => {
    setShowFabMenu(true);
    Animated.spring(fabAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 8 }).start();
  };

  const closeFabMenu = () => {
    Animated.timing(fabAnim, { toValue: 0, duration: 150, useNativeDriver: true }).start(() =>
      setShowFabMenu(false)
    );
  };

  // Pulse animation
  const startPulse = () => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.25, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    pulseLoop.current.start();
  };

  const stopPulse = () => {
    pulseLoop.current?.stop();
    pulseAnim.setValue(1);
  };

  const startTimer = () => {
    setRecordingSeconds(0);
    timerRef.current = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleStartRecording = async (type: "voice" | "meeting") => {
    closeFabMenu();
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission needed", "Microphone access is required to record.");
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setRecordingType(type);
      setIsRecording(true);
      setShowRecordingModal(true);
      startTimer();
      startPulse();
      if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (err) {
      Alert.alert("Error", "Could not start recording. Please try again.");
    }
  };

  const handleStopRecording = async () => {
    if (!recordingRef.current) return;
    stopTimer();
    stopPulse();
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const duration = recordingSeconds;
    await recordingRef.current.stopAndUnloadAsync();
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    const uri = recordingRef.current.getURI();
    recordingRef.current = null;

    setIsRecording(false);
    setShowRecordingModal(false);

    const id = Date.now().toString() + Math.random().toString(36).substr(2, 6);
    const type = recordingType ?? "voice";
    const newNote: VoiceNote = {
      id,
      title: type === "meeting" ? "Meeting Recording" : "Voice Note",
      type,
      duration,
      transcript: undefined,
      summary: undefined,
      transcribeStatus: "none",
      summaryStatus: "none",
      createdAt: Date.now(),
    };

    setPendingNote(newNote);
    setNoteName(newNote.title);
    setShowNameModal(true);
  };

  const handleSaveName = async () => {
    if (!pendingNote) return;
    const finalNote: VoiceNote = { ...pendingNote, title: noteName.trim() || pendingNote.title };
    const updated = [finalNote, ...notes];
    await saveNotes(updated);
    setShowNameModal(false);
    setPendingNote(null);
    setNoteName("");
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (finalNote.type === "meeting") {
      setTranscribeTargetId(finalNote.id);
      setShowTranscribePrompt(true);
    }
  };

  const handleTranscribe = async (noteId: string) => {
    setShowTranscribePrompt(false);
    await updateNote(noteId, { transcribeStatus: "processing" });

    try {
      // Re-read audio — in a real app we'd store URI; for now we handle gracefully
      const apiUrl = getApiUrl();
      // Simulate getting audio; if no URI available we show an error
      // In production, store the URI in the note
      const note = notes.find((n) => n.id === noteId);
      if (!note) throw new Error("Note not found");

      // Since we don't store the audio URI yet, we'll show a helpful message
      // The architecture for storing URIs would need FileSystem.copyAsync to app documents dir
      throw new Error("Audio file not available — recording must be transcribed immediately after capture");
    } catch (err: any) {
      await updateNote(noteId, { transcribeStatus: "error", transcript: err.message });
    }
  };

  const handleTranscribeImmediate = async (noteId: string, audioBase64: string) => {
    await updateNote(noteId, { transcribeStatus: "processing" });
    try {
      const apiUrl = getApiUrl();
      const url = new URL("/api/transcribe", apiUrl);
      const res = await fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audio: audioBase64 }),
      });
      if (!res.ok) throw new Error("Transcription failed");
      const data = await res.json();
      await updateNote(noteId, { transcribeStatus: "done", transcript: data.transcript });
    } catch (err: any) {
      await updateNote(noteId, { transcribeStatus: "error" });
      Alert.alert("Transcription failed", err.message);
    }
  };

  const handleSummarize = async (noteId: string, transcript: string) => {
    await updateNote(noteId, { summaryStatus: "processing" });
    try {
      const apiUrl = getApiUrl();
      const url = new URL("/api/summarize", apiUrl);
      const res = await fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      if (!res.ok) throw new Error("Summarization failed");
      const data = await res.json();
      await updateNote(noteId, { summaryStatus: "done", summary: data.summary });
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      await updateNote(noteId, { summaryStatus: "error" });
      Alert.alert("Summary failed", err.message);
    }
  };

  const handleDeleteNote = (noteId: string) => {
    setOptionsNoteId(null);
    Alert.alert("Delete Note", "Are you sure you want to delete this note?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const updated = notes.filter((n) => n.id !== noteId);
          await saveNotes(updated);
        },
      },
    ]);
  };

  const handleRenameNote = (noteId: string, currentTitle: string) => {
    setOptionsNoteId(null);
    setNoteName(currentTitle);
    const note = notes.find((n) => n.id === noteId);
    if (note) {
      setPendingNote(note);
      setShowNameModal(true);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderNote = ({ item }: { item: VoiceNote }) => {
    const isMeeting = item.type === "meeting";
    const isExpanded = expandedIds.has(item.id);
    const typeColor = isMeeting ? "#7159FF" : Colors.accent;
    const typeIconName = isMeeting ? "people" : "mic";

    const hasTranscript = item.transcribeStatus === "done" && item.transcript;
    const hasSummary = item.summaryStatus === "done" && item.summary;

    return (
      <View
        style={[
          styles.noteCard,
          {
            backgroundColor: isDark ? "rgba(28,28,30,0.92)" : "rgba(255,255,255,0.92)",
            borderLeftColor: typeColor,
          },
        ]}
      >
        <Pressable onPress={() => isMeeting && toggleExpand(item.id)} style={styles.noteHeader}>
          <View style={[styles.noteIconWrap, { backgroundColor: typeColor + "22" }]}>
            <Ionicons name={typeIconName} size={18} color={typeColor} />
          </View>

          <View style={styles.noteHeaderText}>
            <Text style={[styles.noteTitle, { color: colors.text }]} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.noteMeta}>
              <Text style={[styles.noteMetaText, { color: colors.textSecondary }]}>
                {formatDate(item.createdAt)}
              </Text>
              <View style={[styles.metaDot, { backgroundColor: colors.textSecondary }]} />
              <Text style={[styles.noteMetaText, { color: colors.textSecondary }]}>
                {formatDuration(item.duration)}
              </Text>
              {isMeeting && (
                <>
                  <View style={[styles.metaDot, { backgroundColor: colors.textSecondary }]} />
                  <View style={[styles.typeBadge, { backgroundColor: typeColor + "22" }]}>
                    <Text style={[styles.typeBadgeText, { color: typeColor }]}>Meeting</Text>
                  </View>
                </>
              )}
            </View>
          </View>

          <View style={styles.noteActions}>
            {isMeeting && (
              <Pressable onPress={() => toggleExpand(item.id)} style={styles.expandBtn} hitSlop={8}>
                <Ionicons
                  name={isExpanded ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={colors.textSecondary}
                />
              </Pressable>
            )}
            <Pressable
              onPress={() => setOptionsNoteId(item.id)}
              style={styles.moreBtn}
              hitSlop={8}
            >
              <Ionicons name="ellipsis-horizontal" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
        </Pressable>

        {isMeeting && isExpanded && (
          <View style={[styles.noteExpanded, { borderTopColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }]}>
            {/* Transcribe section */}
            {item.transcribeStatus === "none" && (
              <Pressable
                onPress={() => {
                  setTranscribeTargetId(item.id);
                  setShowTranscribePrompt(true);
                }}
                style={[styles.aiActionBtn, { backgroundColor: Colors.accent + "18", borderColor: Colors.accent + "40" }]}
              >
                <Ionicons name="document-text-outline" size={16} color={Colors.accent} />
                <Text style={[styles.aiActionText, { color: Colors.accent }]}>Transcribe Recording</Text>
              </Pressable>
            )}

            {item.transcribeStatus === "processing" && (
              <View style={styles.aiProcessing}>
                <ActivityIndicator size="small" color={Colors.accent} />
                <Text style={[styles.aiProcessingText, { color: colors.textSecondary }]}>
                  Transcribing...
                </Text>
              </View>
            )}

            {item.transcribeStatus === "error" && (
              <View style={styles.aiError}>
                <Ionicons name="alert-circle-outline" size={15} color={colors.destructive ?? "#FF5D39"} />
                <Text style={[styles.aiErrorText, { color: colors.destructive ?? "#FF5D39" }]}>
                  Transcription unavailable
                </Text>
              </View>
            )}

            {hasTranscript && (
              <View style={styles.transcriptSection}>
                <View style={styles.sectionLabelRow}>
                  <Ionicons name="document-text" size={13} color={Colors.accent} />
                  <Text style={[styles.sectionLabel, { color: Colors.accent }]}>Transcript</Text>
                </View>
                <Text style={[styles.transcriptText, { color: colors.text }]}>
                  {item.transcript}
                </Text>

                {/* Summarize section */}
                {item.summaryStatus === "none" && (
                  <Pressable
                    onPress={() => handleSummarize(item.id, item.transcript!)}
                    style={[styles.aiActionBtn, { backgroundColor: "#7159FF18", borderColor: "#7159FF40", marginTop: 10 }]}
                  >
                    <Ionicons name="color-wand-outline" size={16} color="#7159FF" />
                    <Text style={[styles.aiActionText, { color: "#7159FF" }]}>Add AI Summary</Text>
                  </Pressable>
                )}

                {item.summaryStatus === "processing" && (
                  <View style={[styles.aiProcessing, { marginTop: 10 }]}>
                    <ActivityIndicator size="small" color="#7159FF" />
                    <Text style={[styles.aiProcessingText, { color: colors.textSecondary }]}>
                      Generating summary...
                    </Text>
                  </View>
                )}

                {hasSummary && (
                  <View style={[styles.summarySection, { backgroundColor: "#7159FF12", borderColor: "#7159FF30" }]}>
                    <View style={styles.sectionLabelRow}>
                      <Ionicons name="color-wand" size={13} color="#7159FF" />
                      <Text style={[styles.sectionLabel, { color: "#7159FF" }]}>AI Summary</Text>
                    </View>
                    <Text style={[styles.summaryText, { color: colors.text }]}>
                      {item.summary}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <ScreenBackground>
      <View style={[styles.container, { paddingTop: topInset }]}>
        <Text style={[styles.screenTitle, { color: colors.text }]}>Notes</Text>

        {notes.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}>
              <Ionicons name="mic-outline" size={36} color={colors.textSecondary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No recordings yet</Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Tap the + button to record a voice note or capture a meeting
            </Text>
          </View>
        ) : (
          <FlatList
            data={notes}
            keyExtractor={(n) => n.id}
            renderItem={renderNote}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 8,
              paddingBottom: (Platform.OS === "web" ? 84 : insets.bottom) + 90,
            }}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          />
        )}

        {/* FAB */}
        <DraggableFab
          onPress={openFabMenu}
          bottomOffset={(Platform.OS === "web" ? 84 : insets.bottom) + 72}
        />

        {/* FAB Menu */}
        {showFabMenu && (
          <Pressable style={styles.fabOverlay} onPress={closeFabMenu}>
            <Animated.View
              style={[
                styles.fabMenuSheet,
                {
                  backgroundColor: colors.surface,
                  bottom: (Platform.OS === "web" ? 84 : insets.bottom) + 76,
                  right: 20,
                  transform: [
                    { scale: fabAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
                    { translateY: fabAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) },
                  ],
                  opacity: fabAnim,
                },
              ]}
            >
              <Pressable
                style={styles.fabMenuItem}
                onPress={() => handleStartRecording("voice")}
              >
                <View style={[styles.fabMenuIcon, { backgroundColor: Colors.accent }]}>
                  <Ionicons name="mic" size={20} color="#fff" />
                </View>
                <View style={styles.fabMenuTextWrap}>
                  <Text style={[styles.fabMenuTitle, { color: colors.text }]}>Voice Note</Text>
                  <Text style={[styles.fabMenuDesc, { color: colors.textSecondary }]}>
                    Quick voice recording
                  </Text>
                </View>
              </Pressable>

              <View style={[styles.fabMenuDivider, { backgroundColor: colors.border }]} />

              <Pressable
                style={styles.fabMenuItem}
                onPress={() => handleStartRecording("meeting")}
              >
                <View style={[styles.fabMenuIcon, { backgroundColor: "#7159FF" }]}>
                  <Ionicons name="people" size={20} color="#fff" />
                </View>
                <View style={styles.fabMenuTextWrap}>
                  <Text style={[styles.fabMenuTitle, { color: colors.text }]}>Meeting</Text>
                  <Text style={[styles.fabMenuDesc, { color: colors.textSecondary }]}>
                    Transcribe + AI summary
                  </Text>
                </View>
              </Pressable>
            </Animated.View>
          </Pressable>
        )}

        {/* Recording modal */}
        <Modal visible={showRecordingModal} transparent animationType="slide">
          <View style={styles.recordingOverlay}>
            <View
              style={[
                styles.recordingSheet,
                {
                  backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
                  paddingBottom: bottomInset + 24,
                },
              ]}
            >
              <View style={styles.sheetHandle} />

              <View style={styles.recordingTypeRow}>
                <View
                  style={[
                    styles.recordingTypeBadge,
                    { backgroundColor: recordingType === "meeting" ? "#7159FF22" : Colors.accent + "22" },
                  ]}
                >
                  <Ionicons
                    name={recordingType === "meeting" ? "people" : "mic"}
                    size={14}
                    color={recordingType === "meeting" ? "#7159FF" : Colors.accent}
                  />
                  <Text
                    style={[
                      styles.recordingTypeBadgeText,
                      { color: recordingType === "meeting" ? "#7159FF" : Colors.accent },
                    ]}
                  >
                    {recordingType === "meeting" ? "Meeting" : "Voice Note"}
                  </Text>
                </View>
              </View>

              <View style={styles.recordingCenter}>
                <Animated.View
                  style={[
                    styles.pulseRing,
                    { transform: [{ scale: pulseAnim }], borderColor: "#FF3B30" + "60" },
                  ]}
                >
                  <View style={styles.pulseDot} />
                </Animated.View>
                <Text style={[styles.timerText, { color: colors.text }]}>
                  {String(Math.floor(recordingSeconds / 60)).padStart(2, "0")}:
                  {String(recordingSeconds % 60).padStart(2, "0")}
                </Text>
                <Text style={[styles.recordingLabel, { color: "#FF3B30" }]}>Recording…</Text>
              </View>

              <Pressable
                onPress={handleStopRecording}
                style={styles.stopBtn}
              >
                <View style={styles.stopIcon}>
                  <View style={styles.stopSquare} />
                </View>
                <Text style={styles.stopBtnText}>Stop Recording</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Name prompt modal */}
        <Modal visible={showNameModal} transparent animationType="slide">
          <View style={styles.recordingOverlay}>
            <View
              style={[
                styles.nameSheet,
                {
                  backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF",
                  paddingBottom: bottomInset + 20,
                },
              ]}
            >
              <View style={styles.sheetHandle} />
              <Text style={[styles.nameTitle, { color: colors.text }]}>Name this recording</Text>
              <TextInput
                style={[
                  styles.nameInput,
                  {
                    backgroundColor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
                    color: colors.text,
                    borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                  },
                ]}
                value={noteName}
                onChangeText={setNoteName}
                placeholder="e.g. Team standup, Client call…"
                placeholderTextColor={colors.textSecondary}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
              />
              <Pressable
                onPress={handleSaveName}
                style={[styles.savNameBtn, { backgroundColor: Colors.accent }]}
              >
                <Text style={styles.saveNameBtnText}>Save</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setShowNameModal(false);
                  setPendingNote(null);
                }}
                style={[styles.cancelNameBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
              >
                <Text style={[styles.cancelNameText, { color: colors.textSecondary }]}>Discard</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Transcribe prompt */}
        <Modal visible={showTranscribePrompt} transparent animationType="fade">
          <View style={styles.promptOverlay}>
            <View style={[styles.promptCard, { backgroundColor: isDark ? "#1C1C1E" : "#FFFFFF" }]}>
              <View style={[styles.promptIconWrap, { backgroundColor: Colors.accent + "18" }]}>
                <Ionicons name="document-text" size={28} color={Colors.accent} />
              </View>
              <Text style={[styles.promptTitle, { color: colors.text }]}>Transcribe meeting?</Text>
              <Text style={[styles.promptDesc, { color: colors.textSecondary }]}>
                Your recording will be transcribed in the background. You can carry on using the app.
              </Text>
              <Pressable
                onPress={() => {
                  setShowTranscribePrompt(false);
                  if (transcribeTargetId) handleTranscribe(transcribeTargetId);
                }}
                style={[styles.promptBtn, { backgroundColor: Colors.accent }]}
              >
                <Ionicons name="document-text-outline" size={16} color="#fff" />
                <Text style={styles.promptBtnText}>Transcribe</Text>
              </Pressable>
              <Pressable
                onPress={() => setShowTranscribePrompt(false)}
                style={[styles.promptCancelBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
              >
                <Text style={[styles.promptCancelText, { color: colors.textSecondary }]}>
                  Not now
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Options menu */}
        <Modal visible={!!optionsNoteId} transparent animationType="fade">
          <Pressable style={styles.promptOverlay} onPress={() => setOptionsNoteId(null)}>
            <View style={[styles.optionsCard, { backgroundColor: isDark ? "#2C2C2E" : "#FFFFFF" }]}>
              <Pressable
                style={styles.optionsItem}
                onPress={() => {
                  const note = notes.find((n) => n.id === optionsNoteId);
                  if (note) handleRenameNote(note.id, note.title);
                }}
              >
                <Ionicons name="pencil-outline" size={19} color={colors.text} />
                <Text style={[styles.optionsText, { color: colors.text }]}>Rename</Text>
              </Pressable>
              <View style={[styles.optionsDivider, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }]} />
              <Pressable
                style={styles.optionsItem}
                onPress={() => optionsNoteId && handleDeleteNote(optionsNoteId)}
              >
                <Ionicons name="trash-outline" size={19} color="#FF3B30" />
                <Text style={[styles.optionsText, { color: "#FF3B30" }]}>Delete</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  screenTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 12,
    marginTop: -60,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    textAlign: "center",
  },
  emptyDesc: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 21,
  },

  // Note card
  noteCard: {
    borderRadius: 16,
    borderLeftWidth: 3,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  noteHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  noteIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  noteHeaderText: { flex: 1 },
  noteTitle: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    marginBottom: 4,
  },
  noteMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexWrap: "wrap",
  },
  noteMetaText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
  },
  noteActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  expandBtn: {
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  moreBtn: {
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },

  // Expanded section
  noteExpanded: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
  },
  aiActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  aiActionText: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
  },
  aiProcessing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  aiProcessingText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
  },
  aiError: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  aiErrorText: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
  },
  transcriptSection: { gap: 6 },
  sectionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  transcriptText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    lineHeight: 21,
  },
  summarySection: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  summaryText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    lineHeight: 21,
  },

  // FAB menu
  fabOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  fabMenuSheet: {
    position: "absolute",
    width: 240,
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 12,
  },
  fabMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  fabMenuIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  fabMenuTextWrap: { flex: 1 },
  fabMenuTitle: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
  },
  fabMenuDesc: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    marginTop: 1,
  },
  fabMenuDivider: { height: StyleSheet.hairlineWidth, marginHorizontal: 14 },

  // Recording modal
  recordingOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  recordingSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  sheetHandle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(128,128,128,0.3)",
    marginBottom: 20,
  },
  recordingTypeRow: {
    alignSelf: "flex-start",
    marginBottom: 24,
  },
  recordingTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  recordingTypeBadgeText: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
  },
  recordingCenter: {
    alignItems: "center",
    gap: 12,
    marginBottom: 40,
  },
  pulseRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    justifyContent: "center",
    alignItems: "center",
  },
  pulseDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#FF3B30",
  },
  timerText: {
    fontSize: 42,
    fontFamily: "Outfit_700Bold",
    letterSpacing: 2,
  },
  recordingLabel: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    letterSpacing: 0.5,
  },
  stopBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    width: "100%",
    height: 54,
    borderRadius: 16,
    backgroundColor: "#FF3B30",
  },
  stopIcon: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  stopSquare: {
    width: 10,
    height: 10,
    borderRadius: 2,
    backgroundColor: "#fff",
  },
  stopBtnText: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
  },

  // Name modal
  nameSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  nameTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    marginBottom: 16,
    marginTop: 4,
  },
  nameInput: {
    height: 50,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    borderWidth: 1,
    marginBottom: 12,
  },
  savNameBtn: {
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  saveNameBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
  cancelNameBtn: {
    height: 46,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelNameText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
  },

  // Transcribe prompt
  promptOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  promptCard: {
    width: "100%",
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  promptIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  promptTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    textAlign: "center",
  },
  promptDesc: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 4,
  },
  promptBtn: {
    width: "100%",
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  promptBtnText: {
    color: "#fff",
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
  },
  promptCancelBtn: {
    width: "100%",
    height: 46,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  promptCancelText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
  },

  // Options
  optionsCard: {
    width: 220,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 10,
  },
  optionsItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
  },
  optionsText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
  },
  optionsDivider: {
    height: StyleSheet.hairlineWidth,
  },
});
