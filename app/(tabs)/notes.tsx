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
  KeyboardAvoidingView,
  Keyboard,
  Share,
  InteractionManager,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTheme } from "@/hooks/useTheme";
import { useData } from "@/contexts/DataContext";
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
  audioUri?: string;
  transcript?: string;
  summary?: string;
  userNotes?: string;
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
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear();

  if (isToday) return `Today ${time}`;
  if (isYesterday) return `Yesterday ${time}`;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })} ${time}`;
}

export default function NotesScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { projects, createTask } = useData();

  const [notes, setNotes] = useState<VoiceNote[]>([]);
  const notesRef = useRef<VoiceNote[]>([]);
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  // Recording
  const [recordingType, setRecordingType] = useState<"voice" | "meeting" | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [showRecordingModal, setShowRecordingModal] = useState(false);

  // Name prompt
  const [showNameModal, setShowNameModal] = useState(false);
  const [pendingNote, setPendingNote] = useState<VoiceNote | null>(null);
  const [noteName, setNoteName] = useState("");

  // Transcribe prompt
  const [showTranscribePrompt, setShowTranscribePrompt] = useState(false);
  const [transcribeTargetId, setTranscribeTargetId] = useState<string | null>(null);

  // Expanded notes
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  // Options menu
  const [optionsNoteId, setOptionsNoteId] = useState<string | null>(null);
  const pendingShareRef = useRef<string | null>(null);

  // Playback
  const [playingNoteId, setPlayingNoteId] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  // Add to list picker
  const [showListPicker, setShowListPicker] = useState(false);
  const [listPickerNoteId, setListPickerNoteId] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const pendingAudioUri = useRef<string | null>(null);
  const isSavingName = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);
  const fabAnim = useRef(new Animated.Value(0)).current;

  const topInset = Platform.OS === "web" ? 67 : insets.top;
  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  useEffect(() => {
    loadNotes();
    return () => {
      soundRef.current?.unloadAsync();
    };
  }, []);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const loadNotes = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: VoiceNote[] = JSON.parse(raw);
        // Deduplicate on load to fix any pre-existing bad data
        const seen = new Set<string>();
        const deduped = parsed.filter((n) => {
          if (seen.has(n.id)) return false;
          seen.add(n.id);
          return true;
        });
        setNotes(deduped);
        notesRef.current = deduped;
        // Write back if we cleaned anything up
        if (deduped.length !== parsed.length) {
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(deduped));
        }
      }
    } catch {}
  };

  const saveNotes = async (updated: VoiceNote[]) => {
    // Deduplicate by ID — safety net against race conditions
    const seen = new Set<string>();
    const deduped = updated.filter((n) => {
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    });
    setNotes(deduped);
    notesRef.current = deduped;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(deduped));
  };

  const updateNote = useCallback(async (id: string, patch: Partial<VoiceNote>) => {
    setNotes((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, ...patch } : n));
      notesRef.current = updated;
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // FAB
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

  // Recording
  const handleStartRecording = async (type: "voice" | "meeting") => {
    // Close the FAB menu and wait for its Modal to fully dismiss
    closeFabMenu();
    await new Promise((resolve) => setTimeout(resolve, 250));

    // Stop any active playback before recording
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {}
      soundRef.current = null;
      setPlayingNoteId(null);
    }

    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert("Permission needed", "Microphone access is required to record.");
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        interruptionModeIOS: 1,
        shouldDuckAndroid: true,
        interruptionModeAndroid: 1,
        playThroughEarpieceAndroid: false,
      });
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
    } catch (err: any) {
      console.error("Recording error:", err);
      Alert.alert("Could not start recording", err?.message || "Please check microphone permissions and try again.");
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
    const tempUri = recordingRef.current.getURI();
    recordingRef.current = null;

    setIsRecording(false);
    setShowRecordingModal(false);

    const id = Date.now().toString() + Math.random().toString(36).substr(2, 6);
    const type = recordingType ?? "voice";

    // Copy audio to permanent storage
    let permanentUri: string | undefined;
    if (tempUri && Platform.OS !== "web") {
      try {
        const dest = FileSystem.documentDirectory + `recording_${id}.m4a`;
        await FileSystem.copyAsync({ from: tempUri, to: dest });
        permanentUri = dest;
      } catch {
        permanentUri = tempUri;
      }
    } else {
      permanentUri = tempUri ?? undefined;
    }

    pendingAudioUri.current = permanentUri ?? null;

    const newNote: VoiceNote = {
      id,
      title: type === "meeting" ? "Meeting Recording" : "Voice Note",
      type,
      duration,
      audioUri: permanentUri,
      transcribeStatus: "none",
      summaryStatus: "none",
      createdAt: Date.now(),
    };

    setPendingNote(newNote);
    setNoteName(newNote.title);
    setShowNameModal(true);
  };

  const handleSaveName = async () => {
    if (!pendingNote || isSavingName.current) return;
    isSavingName.current = true;
    Keyboard.dismiss();
    const finalNote: VoiceNote = {
      ...pendingNote,
      title: noteName.trim() || pendingNote.title,
      audioUri: pendingAudioUri.current ?? pendingNote.audioUri,
    };
    // If the note already exists (rename), replace in-place; otherwise prepend
    const isRename = notesRef.current.some((n) => n.id === finalNote.id);
    const updated = isRename
      ? notesRef.current.map((n) => (n.id === finalNote.id ? finalNote : n))
      : [finalNote, ...notesRef.current];
    await saveNotes(updated);
    setShowNameModal(false);
    setPendingNote(null);
    setNoteName("");
    pendingAudioUri.current = null;
    isSavingName.current = false;
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (finalNote.type === "meeting" && finalNote.audioUri && !isRename) {
      setTranscribeTargetId(finalNote.id);
      setShowTranscribePrompt(true);
    }
  };

  // Transcription — reads stored audioUri
  const handleTranscribe = async (noteId: string) => {
    setShowTranscribePrompt(false);
    const note = notesRef.current.find((n) => n.id === noteId);
    if (!note?.audioUri) {
      await updateNote(noteId, {
        transcribeStatus: "error",
        transcript: "Audio file unavailable",
      });
      return;
    }

    await updateNote(noteId, { transcribeStatus: "processing" });

    // Run in background — user can carry on
    (async () => {
      try {
        let base64Audio: string;
        if (Platform.OS === "web") {
          const response = await fetch(note.audioUri!);
          const blob = await response.blob();
          base64Audio = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(",")[1]);
            reader.readAsDataURL(blob);
          });
        } else {
          base64Audio = await FileSystem.readAsStringAsync(note.audioUri!, {
            encoding: "base64" as any,
          });
        }

        const url = new URL("/api/transcribe", getApiUrl());
        const res = await fetch(url.toString(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audio: base64Audio }),
        });
        if (!res.ok) throw new Error("Transcription failed");
        const data = await res.json();
        await updateNote(noteId, { transcribeStatus: "done", transcript: data.transcript });

        // Auto-expand to show the result
        setExpandedIds((prev) => new Set([...prev, noteId]));
      } catch (err: any) {
        await updateNote(noteId, { transcribeStatus: "error" });
        Alert.alert("Transcription failed", err.message || "Please try again.");
      }
    })();
  };

  // Summarize
  const handleSummarize = async (noteId: string, transcript: string) => {
    await updateNote(noteId, { summaryStatus: "processing" });
    (async () => {
      try {
        const url = new URL("/api/summarize", getApiUrl());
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
        Alert.alert("Summary failed", err.message || "Please try again.");
      }
    })();
  };

  // Playback
  const handlePlayNote = async (note: VoiceNote) => {
    if (!note.audioUri) {
      Alert.alert("No audio", "Audio file is not available for playback.");
      return;
    }

    if (playingNoteId === note.id) {
      await soundRef.current?.stopAsync();
      await soundRef.current?.unloadAsync();
      soundRef.current = null;
      setPlayingNoteId(null);
      return;
    }

    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }

    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const { sound } = await Audio.Sound.createAsync({ uri: note.audioUri });
      soundRef.current = sound;
      setPlayingNoteId(note.id);
      await sound.playAsync();
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          soundRef.current?.unloadAsync();
          soundRef.current = null;
          setPlayingNoteId(null);
        }
      });
    } catch {
      setPlayingNoteId(null);
      Alert.alert("Playback failed", "Could not play this recording.");
    }
  };

  // Delete
  const handleDeleteNote = (noteId: string) => {
    setOptionsNoteId(null);
    Alert.alert("Delete Note", "Are you sure you want to delete this note?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const note = notesRef.current.find((n) => n.id === noteId);
          if (note?.audioUri && Platform.OS !== "web") {
            FileSystem.deleteAsync(note.audioUri, { idempotent: true }).catch(() => {});
          }
          await saveNotes(notes.filter((n) => n.id !== noteId));
        },
      },
    ]);
  };

  // Rename
  const handleRenameNote = (noteId: string, currentTitle: string) => {
    setOptionsNoteId(null);
    const note = notes.find((n) => n.id === noteId);
    if (note) {
      setPendingNote(note);
      setNoteName(currentTitle);
      setShowNameModal(true);
    }
  };

  // Add to list
  const handleAddToList = async (projectId: string | null, projectName: string) => {
    const note = listPickerNoteId ? notesRef.current.find((n) => n.id === listPickerNoteId) : null;
    if (!note) return;
    try {
      const newTask = await createTask(note.title, projectId);
      // Persist the voice link so the task detail screen can show a player
      if (note.audioUri && newTask?.id) {
        const raw = await AsyncStorage.getItem("@simplrr_voice_task_links");
        const links = raw ? JSON.parse(raw) : {};
        links[newTask.id] = {
          noteId: note.id,
          audioUri: note.audioUri,
          noteTitle: note.title,
          duration: note.duration,
        };
        await AsyncStorage.setItem("@simplrr_voice_task_links", JSON.stringify(links));
      }
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowListPicker(false);
      setListPickerNoteId(null);
      Alert.alert("Added", `Task added to ${projectName}.`);
    } catch (err: any) {
      Alert.alert("Error", err?.message || "Could not add the task.");
    }
  };

  const openAddToList = (noteId: string) => {
    setOptionsNoteId(null);
    setListPickerNoteId(noteId);
    setShowListPicker(true);
  };

  const doShareNote = (noteId: string) => {
    const note = notesRef.current.find((n) => n.id === noteId);
    if (!note) return;
    pendingShareRef.current = null;

    const hasSummary = !!note.summary?.trim();
    const hasTranscript = !!note.transcript?.trim();

    const lines: string[] = [];
    lines.push(`📋 ${note.title}`);
    lines.push(`${formatDate(note.createdAt)} · ${formatDuration(note.duration)}`);

    if (hasSummary) {
      lines.push("");
      lines.push("─── Summary ───");
      lines.push(note.summary!.trim());
    }

    if (hasTranscript) {
      lines.push("");
      lines.push("─── Transcript ───");
      lines.push(note.transcript!.trim());
    }

    if (!hasSummary && !hasTranscript) {
      lines.push("");
      lines.push("This recording has not been transcribed yet.");
      lines.push("Open Simplrr to generate a transcript and summary.");
    }

    lines.push("");
    lines.push("— Shared via Simplrr – Your personal AI meeting note taker! Try me at www.simplrr.ai");

    Share.share({ message: lines.join("\n"), title: note.title }).catch(() => {});
  };

  const handleOptionsDismiss = () => {
    if (pendingShareRef.current) {
      doShareNote(pendingShareRef.current);
    }
  };

  const handleShareNote = (noteId: string) => {
    const note = notes.find((n) => n.id === noteId);
    if (!note) return;
    pendingShareRef.current = noteId;
    setOptionsNoteId(null);
    // On Android onDismiss is not fired — use InteractionManager there
    if (Platform.OS !== "ios") {
      InteractionManager.runAfterInteractions(() => {
        if (pendingShareRef.current) doShareNote(pendingShareRef.current);
      });
    }
    // On iOS: handleOptionsDismiss fires via Modal onDismiss after animation ends
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allLists = [
    { id: null, name: "Brain Dump" },
    ...projects.map((p) => ({ id: p.id, name: p.name })),
  ];

  const renderNote = ({ item }: { item: VoiceNote }) => {
    const isMeeting = item.type === "meeting";
    const isExpanded = expandedIds.has(item.id);
    const isPlaying = playingNoteId === item.id;
    const typeColor = isMeeting ? "#7159FF" : Colors.accent;
    const typeIconName: any = isMeeting ? "people" : "mic";
    const hasAudio = !!item.audioUri;
    const hasTranscript = item.transcribeStatus === "done" && !!item.transcript;
    const hasSummary = item.summaryStatus === "done" && !!item.summary;

    return (
      <View
        style={[
          styles.noteCard,
          {
            backgroundColor: isDark ? "rgba(30,30,35,0.55)" : "rgba(255,255,255,0.55)",
            borderLeftColor: typeColor,
          },
        ]}
      >
        <View style={styles.noteHeader}>
          {/* Play button */}
          <Pressable
            onPress={() => handlePlayNote(item)}
            style={[styles.noteIconWrap, { backgroundColor: isPlaying ? typeColor : typeColor + "22" }]}
            hitSlop={6}
          >
            <Ionicons
              name={isPlaying ? "stop" : "play"}
              size={16}
              color={isPlaying ? "#fff" : typeColor}
            />
          </Pressable>

          <Pressable
            style={styles.noteHeaderText}
            onPress={() => isMeeting && toggleExpand(item.id)}
          >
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
                  <View style={[styles.typeBadge, { backgroundColor: "#7159FF22" }]}>
                    <Text style={[styles.typeBadgeText, { color: "#7159FF" }]}>Meeting</Text>
                  </View>
                </>
              )}
            </View>
          </Pressable>

          <View style={styles.noteActions}>
            {isMeeting && (
              <Pressable onPress={() => toggleExpand(item.id)} style={styles.iconBtn} hitSlop={8}>
                <Ionicons
                  name={isExpanded ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={colors.textSecondary}
                />
              </Pressable>
            )}
            <Pressable onPress={() => setOptionsNoteId(item.id)} style={styles.iconBtn} hitSlop={8}>
              <Ionicons name="ellipsis-horizontal" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Meeting expanded section */}
        {isMeeting && isExpanded && (
          <View
            style={[
              styles.expandedSection,
              { borderTopColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" },
            ]}
          >
            {item.transcribeStatus === "none" && (
              <Pressable
                onPress={() => { setTranscribeTargetId(item.id); setShowTranscribePrompt(true); }}
                style={[styles.aiBtn, { backgroundColor: Colors.accent + "18", borderColor: Colors.accent + "40" }]}
              >
                <Ionicons name="document-text-outline" size={15} color={Colors.accent} />
                <Text style={[styles.aiBtnText, { color: Colors.accent }]}>Transcribe Recording</Text>
              </Pressable>
            )}

            {item.transcribeStatus === "processing" && (
              <View style={styles.aiStatus}>
                <ActivityIndicator size="small" color={Colors.accent} />
                <Text style={[styles.aiStatusText, { color: colors.textSecondary }]}>Transcribing in background…</Text>
              </View>
            )}

            {item.transcribeStatus === "error" && (
              <View style={styles.aiStatus}>
                <Ionicons name="alert-circle-outline" size={15} color={colors.destructive} />
                <Text style={[styles.aiStatusText, { color: colors.destructive }]}>Transcription failed — tap to retry</Text>
                <Pressable
                  onPress={() => { setTranscribeTargetId(item.id); setShowTranscribePrompt(true); }}
                  hitSlop={8}
                >
                  <Ionicons name="refresh-outline" size={16} color={Colors.accent} />
                </Pressable>
              </View>
            )}

            {hasTranscript && (
              <View style={styles.transcriptBlock}>
                <View style={styles.labelRow}>
                  <Ionicons name="document-text" size={12} color={Colors.accent} />
                  <Text style={[styles.sectionLabel, { color: Colors.accent }]}>Transcript</Text>
                </View>
                <Text style={[styles.bodyText, { color: colors.text }]}>{item.transcript}</Text>

                {item.summaryStatus === "none" && (
                  <Pressable
                    onPress={() => handleSummarize(item.id, item.transcript!)}
                    style={[styles.aiBtn, { backgroundColor: "#7159FF18", borderColor: "#7159FF40", marginTop: 10 }]}
                  >
                    <Ionicons name="color-wand-outline" size={15} color="#7159FF" />
                    <Text style={[styles.aiBtnText, { color: "#7159FF" }]}>Add AI Summary</Text>
                  </Pressable>
                )}

                {item.summaryStatus === "processing" && (
                  <View style={[styles.aiStatus, { marginTop: 10 }]}>
                    <ActivityIndicator size="small" color="#7159FF" />
                    <Text style={[styles.aiStatusText, { color: colors.textSecondary }]}>Generating summary…</Text>
                  </View>
                )}

                {hasSummary && (
                  <View style={[styles.summaryBlock, { backgroundColor: "#7159FF12", borderColor: "#7159FF30" }]}>
                    <View style={styles.labelRow}>
                      <Ionicons name="color-wand" size={12} color="#7159FF" />
                      <Text style={[styles.sectionLabel, { color: "#7159FF" }]}>AI Summary</Text>
                    </View>
                    <Text style={[styles.bodyText, { color: colors.text }]}>{item.summary}</Text>
                  </View>
                )}
              </View>
            )}

            {/* Your Notes — user-editable section always visible when expanded */}
            <View style={[styles.userNotesBlock, {
              backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
              borderColor: isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.08)",
            }]}>
              <View style={styles.labelRow}>
                <Ionicons name="create-outline" size={12} color={colors.textSecondary} />
                <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Your Notes</Text>
              </View>
              <TextInput
                style={[styles.userNotesInput, { color: colors.text }]}
                multiline
                placeholder="Add anything the AI missed…"
                placeholderTextColor={isDark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)"}
                value={item.userNotes ?? ""}
                onChangeText={(text) => updateNote(item.id, { userNotes: text })}
                textAlignVertical="top"
                scrollEnabled={false}
              />
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <ScreenBackground>
      <View style={[styles.container, { paddingTop: topInset }]}>
        <Text style={[styles.screenTitle, { color: colors.text }]}>Notes</Text>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
        >
          {notes.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={[styles.emptyGlass, {
                backgroundColor: isDark ? "rgba(30,30,35,0.55)" : "rgba(255,255,255,0.55)",
                borderColor: isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.06)",
              }]}>
                <View style={[styles.emptyIcon, {
                  backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.20)" : "rgba(0,0,0,0.12)",
                }]}>
                  <Ionicons name="mic-outline" size={36} color={colors.textSecondary} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>No recordings yet</Text>
                <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                  Tap the + button to record a voice note or capture a meeting
                </Text>
              </View>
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
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            />
          )}
        </KeyboardAvoidingView>

        {/* FAB */}
        <DraggableFab
          onPress={openFabMenu}
          bottomOffset={(Platform.OS === "web" ? 84 : insets.bottom) + 72}
        />

        {/* FAB Menu — rendered in Modal so it sits above the DraggableFab */}
        <Modal visible={showFabMenu} transparent animationType="none">
          <Pressable style={StyleSheet.absoluteFill} onPress={closeFabMenu}>
            <Animated.View
              style={[
                styles.fabMenuSheet,
                {
                  backgroundColor: colors.surface,
                  bottom: (Platform.OS === "web" ? 84 : insets.bottom) + 100,
                  right: 20,
                  transform: [
                    { scale: fabAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
                    { translateY: fabAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) },
                  ],
                  opacity: fabAnim,
                },
              ]}
            >
              <Pressable style={styles.fabMenuItem} onPress={() => handleStartRecording("voice")}>
                <View style={[styles.fabMenuIcon, { backgroundColor: Colors.accent }]}>
                  <Ionicons name="mic" size={20} color="#fff" />
                </View>
                <View style={styles.fabMenuTextWrap}>
                  <Text style={[styles.fabMenuTitle, { color: colors.text }]}>Voice Note</Text>
                  <Text style={[styles.fabMenuDesc, { color: colors.textSecondary }]}>Quick voice recording</Text>
                </View>
              </Pressable>

              <View style={[styles.fabMenuDivider, { backgroundColor: colors.border }]} />

              <Pressable style={styles.fabMenuItem} onPress={() => handleStartRecording("meeting")}>
                <View style={[styles.fabMenuIcon, { backgroundColor: "#7159FF" }]}>
                  <Ionicons name="people" size={20} color="#fff" />
                </View>
                <View style={styles.fabMenuTextWrap}>
                  <Text style={[styles.fabMenuTitle, { color: colors.text }]}>Meeting</Text>
                  <Text style={[styles.fabMenuDesc, { color: colors.textSecondary }]}>Transcribe + AI summary</Text>
                </View>
              </Pressable>
            </Animated.View>
          </Pressable>
        </Modal>

        {/* Recording modal */}
        <Modal visible={showRecordingModal} transparent animationType="slide">
          <View style={styles.sheetOverlay}>
            <View style={[styles.recordingSheet, { backgroundColor: isDark ? "#1C1C1E" : "#FFF", paddingBottom: bottomInset + 24 }]}>
              <View style={styles.sheetHandle} />
              <View style={styles.recordingTypeBadgeRow}>
                <View style={[styles.typePill, { backgroundColor: recordingType === "meeting" ? "#7159FF22" : Colors.accent + "22" }]}>
                  <Ionicons
                    name={recordingType === "meeting" ? "people" : "mic"}
                    size={13}
                    color={recordingType === "meeting" ? "#7159FF" : Colors.accent}
                  />
                  <Text style={[styles.typePillText, { color: recordingType === "meeting" ? "#7159FF" : Colors.accent }]}>
                    {recordingType === "meeting" ? "Meeting" : "Voice Note"}
                  </Text>
                </View>
              </View>

              <View style={styles.recordingCenter}>
                <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseAnim }], borderColor: "#FF3B3060" }]}>
                  <View style={styles.pulseDot} />
                </Animated.View>
                <Text style={[styles.timerText, { color: colors.text }]}>
                  {String(Math.floor(recordingSeconds / 60)).padStart(2, "0")}:{String(recordingSeconds % 60).padStart(2, "0")}
                </Text>
                <Text style={[styles.recordingLabel, { color: "#FF3B30" }]}>Recording…</Text>
              </View>

              <Pressable onPress={handleStopRecording} style={styles.stopBtn}>
                <View style={styles.stopIconWrap}>
                  <View style={styles.stopSquare} />
                </View>
                <Text style={styles.stopBtnText}>Stop Recording</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Name modal — keyboard-aware */}
        <Modal visible={showNameModal} transparent animationType="slide">
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <Pressable style={styles.sheetOverlay} onPress={Keyboard.dismiss}>
              <Pressable
                style={[styles.nameSheet, { backgroundColor: isDark ? "#1C1C1E" : "#FFF", paddingBottom: bottomInset + 20 }]}
                onPress={() => {}}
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
                  selectTextOnFocus
                />
                <Pressable onPress={handleSaveName} style={[styles.saveBtn, { backgroundColor: Colors.accent }]}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </Pressable>
                <Pressable
                  onPress={() => { setShowNameModal(false); setPendingNote(null); pendingAudioUri.current = null; }}
                  style={[styles.discardBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
                >
                  <Text style={[styles.discardBtnText, { color: colors.textSecondary }]}>Discard</Text>
                </Pressable>
              </Pressable>
            </Pressable>
          </KeyboardAvoidingView>
        </Modal>

        {/* Transcribe prompt */}
        <Modal visible={showTranscribePrompt} transparent animationType="fade">
          <View style={styles.centeredOverlay}>
            <View style={[styles.promptCard, { backgroundColor: isDark ? "#1C1C1E" : "#FFF" }]}>
              <View style={[styles.promptIcon, { backgroundColor: Colors.accent + "18" }]}>
                <Ionicons name="document-text" size={28} color={Colors.accent} />
              </View>
              <Text style={[styles.promptTitle, { color: colors.text }]}>Transcribe meeting?</Text>
              <Text style={[styles.promptDesc, { color: colors.textSecondary }]}>
                Transcription runs in the background — you can carry on using the app.
              </Text>
              <Pressable
                onPress={() => transcribeTargetId && handleTranscribe(transcribeTargetId)}
                style={[styles.promptPrimaryBtn, { backgroundColor: Colors.accent }]}
              >
                <Ionicons name="document-text-outline" size={16} color="#fff" />
                <Text style={styles.promptPrimaryBtnText}>Transcribe</Text>
              </Pressable>
              <Pressable
                onPress={() => setShowTranscribePrompt(false)}
                style={[styles.promptSecondaryBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }]}
              >
                <Text style={[styles.promptSecondaryBtnText, { color: colors.textSecondary }]}>Not now</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        {/* Options menu */}
        <Modal visible={!!optionsNoteId} transparent animationType="fade" onDismiss={handleOptionsDismiss}>
          <Pressable style={styles.centeredOverlay} onPress={() => setOptionsNoteId(null)}>
            <View style={[styles.optionsCard, { backgroundColor: isDark ? "#2C2C2E" : "#FFF" }]}>
              <Pressable
                style={styles.optionsItem}
                onPress={() => {
                  const n = notes.find((x) => x.id === optionsNoteId);
                  if (n) handleRenameNote(n.id, n.title);
                }}
              >
                <Ionicons name="pencil-outline" size={19} color={colors.text} />
                <Text style={[styles.optionsText, { color: colors.text }]}>Rename</Text>
              </Pressable>
              <View style={[styles.optionsDivider, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }]} />
              <Pressable style={styles.optionsItem} onPress={() => optionsNoteId && openAddToList(optionsNoteId)}>
                <Ionicons name="checkbox-outline" size={19} color={colors.text} />
                <Text style={[styles.optionsText, { color: colors.text }]}>Create task</Text>
              </Pressable>
              <View style={[styles.optionsDivider, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }]} />
              <Pressable style={styles.optionsItem} onPress={() => optionsNoteId && handleShareNote(optionsNoteId)}>
                <Ionicons name="share-outline" size={19} color={colors.text} />
                <Text style={[styles.optionsText, { color: colors.text }]}>Share</Text>
              </Pressable>
              <View style={[styles.optionsDivider, { backgroundColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }]} />
              <Pressable style={styles.optionsItem} onPress={() => optionsNoteId && handleDeleteNote(optionsNoteId)}>
                <Ionicons name="trash-outline" size={19} color="#FF3B30" />
                <Text style={[styles.optionsText, { color: "#FF3B30" }]}>Delete</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>

        {/* Add to list picker */}
        <Modal visible={showListPicker} transparent animationType="slide">
          <View style={styles.sheetOverlay}>
            <View style={[styles.listPickerSheet, { backgroundColor: isDark ? "#1C1C1E" : "#FFF", paddingBottom: bottomInset + 16 }]}>
              <View style={styles.sheetHandle} />
              <Text style={[styles.nameTitle, { color: colors.text }]}>Create task in…</Text>
              <FlatList
                data={allLists}
                keyExtractor={(i) => i.id || "braindump"}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => handleAddToList(item.id, item.name)}
                    style={[styles.listPickerRow, { borderBottomColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }]}
                  >
                    <Ionicons
                      name={item.id === null ? "flash" : "folder-outline"}
                      size={20}
                      color={item.id === null ? "#FF9500" : Colors.accent}
                    />
                    <Text style={[styles.listPickerText, { color: colors.text }]}>{item.name}</Text>
                    <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                  </Pressable>
                )}
                style={{ maxHeight: 320 }}
              />
              <Pressable
                onPress={() => { setShowListPicker(false); setListPickerNoteId(null); }}
                style={[styles.discardBtn, { backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", marginTop: 8 }]}
              >
                <Text style={[styles.discardBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </Pressable>
            </View>
          </View>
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
    paddingHorizontal: 32,
    marginTop: -60,
  },
  emptyGlass: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 32,
    paddingHorizontal: 28,
    borderRadius: 24,
    borderWidth: 1,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontFamily: "Outfit_600SemiBold", textAlign: "center" },
  emptyDesc: { fontSize: 14, fontFamily: "Outfit_400Regular", textAlign: "center", lineHeight: 21 },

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
  noteTitle: { fontSize: 15, fontFamily: "Outfit_600SemiBold", marginBottom: 4 },
  noteMeta: { flexDirection: "row", alignItems: "center", gap: 5, flexWrap: "wrap" },
  noteMetaText: { fontSize: 12, fontFamily: "Outfit_400Regular" },
  metaDot: { width: 3, height: 3, borderRadius: 1.5 },
  typeBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  typeBadgeText: { fontSize: 11, fontFamily: "Outfit_600SemiBold" },
  noteActions: { flexDirection: "row", alignItems: "center", gap: 2 },
  iconBtn: { width: 32, height: 32, justifyContent: "center", alignItems: "center" },

  // Expanded
  expandedSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
  },
  aiBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  aiBtnText: { fontSize: 14, fontFamily: "Outfit_600SemiBold" },
  aiStatus: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  aiStatusText: { fontSize: 13, fontFamily: "Outfit_400Regular", flex: 1 },
  transcriptBlock: { gap: 6 },
  labelRow: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 2 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  bodyText: { fontSize: 14, fontFamily: "Outfit_400Regular", lineHeight: 21 },
  summaryBlock: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
    marginTop: 8,
  },
  userNotesBlock: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
    marginTop: 8,
  },
  userNotesInput: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: "Outfit_400Regular",
    minHeight: 60,
  },

  // FAB menu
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
  fabMenuItem: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  fabMenuIcon: { width: 38, height: 38, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  fabMenuTextWrap: { flex: 1 },
  fabMenuTitle: { fontSize: 15, fontFamily: "Outfit_600SemiBold" },
  fabMenuDesc: { fontSize: 12, fontFamily: "Outfit_400Regular", marginTop: 1 },
  fabMenuDivider: { height: StyleSheet.hairlineWidth, marginHorizontal: 14 },

  // Sheet
  sheetOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheetHandle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(128,128,128,0.3)",
    alignSelf: "center",
    marginBottom: 20,
  },

  // Recording sheet
  recordingSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  recordingTypeBadgeRow: { alignSelf: "flex-start", marginBottom: 24 },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  typePillText: { fontSize: 13, fontFamily: "Outfit_600SemiBold" },
  recordingCenter: { alignItems: "center", gap: 12, marginBottom: 40 },
  pulseRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    justifyContent: "center",
    alignItems: "center",
  },
  pulseDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#FF3B30" },
  timerText: { fontSize: 42, fontFamily: "Outfit_700Bold", letterSpacing: 2 },
  recordingLabel: { fontSize: 14, fontFamily: "Outfit_500Medium", letterSpacing: 0.5 },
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
  stopIconWrap: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  stopSquare: { width: 10, height: 10, borderRadius: 2, backgroundColor: "#fff" },
  stopBtnText: { color: "#fff", fontSize: 17, fontFamily: "Outfit_600SemiBold" },

  // Name sheet
  nameSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  nameTitle: { fontSize: 20, fontFamily: "Outfit_700Bold", marginBottom: 16, marginTop: 4 },
  nameInput: {
    height: 50,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    borderWidth: 1,
    marginBottom: 12,
  },
  saveBtn: { height: 50, borderRadius: 14, justifyContent: "center", alignItems: "center", marginBottom: 10 },
  saveBtnText: { color: "#fff", fontSize: 16, fontFamily: "Outfit_600SemiBold" },
  discardBtn: { height: 46, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  discardBtnText: { fontSize: 15, fontFamily: "Outfit_500Medium" },

  // Centered overlay
  centeredOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  // Transcribe prompt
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
  promptIcon: { width: 60, height: 60, borderRadius: 18, justifyContent: "center", alignItems: "center", marginBottom: 4 },
  promptTitle: { fontSize: 20, fontFamily: "Outfit_700Bold", textAlign: "center" },
  promptDesc: { fontSize: 14, fontFamily: "Outfit_400Regular", textAlign: "center", lineHeight: 21, marginBottom: 4 },
  promptPrimaryBtn: {
    width: "100%",
    height: 50,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  promptPrimaryBtnText: { color: "#fff", fontSize: 16, fontFamily: "Outfit_600SemiBold" },
  promptSecondaryBtn: { width: "100%", height: 46, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  promptSecondaryBtnText: { fontSize: 15, fontFamily: "Outfit_500Medium" },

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
  optionsItem: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  optionsText: { fontSize: 15, fontFamily: "Outfit_500Medium" },
  optionsDivider: { height: StyleSheet.hairlineWidth },

  // List picker
  listPickerSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  listPickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listPickerText: { flex: 1, fontSize: 16, fontFamily: "Outfit_500Medium" },
});
