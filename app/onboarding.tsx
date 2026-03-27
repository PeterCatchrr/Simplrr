import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  Platform,
  ViewToken,
  Alert,
  ScrollView,
  Modal,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useData } from "@/contexts/DataContext";
import { useTheme } from "@/hooks/useTheme";
import Colors from "@/constants/colors";
import { registerUser, loginUser, setSyncEmail, pullSync } from "@/lib/sync";
import { getApiUrl } from "@/lib/query-client";
import { fetch } from "expo/fetch";
import { restoreFromServer } from "@/db/database";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface OnboardingStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
}

const STEPS: OnboardingStep[] = [
  {
    id: "welcome",
    title: "Simplrr",
    subtitle: "Less noise. More done.",
    description: "Let's get you set up in 30 seconds.",
    icon: "checkmark-circle",
    iconColor: "#0760FB",
  },
  {
    id: "inbox",
    title: "Brain dump here.",
    subtitle: "We won't judge.",
    description:
      "Inbox catches every random thought so your head doesn't have to. Review later, panic never.",
    icon: "file-tray",
    iconColor: "#0760FB",
  },
  {
    id: "today",
    title: "Pick your battles.",
    subtitle: "Each morning, choose what matters.",
    description:
      "Three focus slots. No more decision fatigue.",
    icon: "star",
    iconColor: "#FFC734",
  },
  {
    id: "logbook",
    title: "Your victory lap.",
    subtitle: "Everything you finish lives here forever.",
    description:
      "Proof you're actually getting stuff done.",
    icon: "checkmark-done",
    iconColor: "#34C759",
  },
  {
    id: "profile",
    title: "One last thing",
    subtitle: "What fuels you?",
    description: "",
    icon: "sparkles",
    iconColor: "#7159FF",
  },
];

export default function OnboardingScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { saveProfile } = useData();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [inspirationMode, setInspirationMode] = useState<"quote" | "verse">("quote");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [mobile, setMobile] = useState("");
  const [dataConsent, setDataConsent] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isSignIn, setIsSignIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [recoveredPassword, setRecoveredPassword] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const goNext = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (currentIndex < STEPS.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
    }
  };

  const handleRecoverPassword = async () => {
    const email = forgotEmail.trim().toLowerCase();
    if (!email) {
      Alert.alert("Required", "Please enter your email address.");
      return;
    }
    setForgotLoading(true);
    try {
      const baseUrl = getApiUrl();
      const res = await fetch(new URL("/api/auth/recover", baseUrl).toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json() as any;
      if (!res.ok) {
        Alert.alert("Not Found", data.error || "No account found with this email.");
        return;
      }
      setRecoveredPassword(data.password);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Something went wrong. Try again.");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleFinish = async () => {
    const trimmedEmail = userEmail.trim().toLowerCase();
    const trimmedPassword = userPassword.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!trimmedEmail || !trimmedPassword) {
      Alert.alert("Required", "Please enter your email and password.");
      return;
    }
    if (!emailRegex.test(trimmedEmail)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    if (isSignIn) {
      setAuthLoading(true);
      try {
        const result = await loginUser(trimmedEmail, trimmedPassword);
        await setSyncEmail(trimmedEmail);
        const serverData = await pullSync(trimmedEmail);
        if (serverData) {
          await restoreFromServer(serverData);
        }
        await saveProfile({
          ...result.profile,
          hasCompletedOnboarding: true,
        });
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        await AsyncStorage.setItem("@simplrr_walkthrough_done", "true");
        router.replace("/(tabs)");
      } catch (err: any) {
        Alert.alert("Sign In Failed", err.message || "Could not sign in. Please check your credentials.");
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    const trimmedName = userName.trim();
    if (!trimmedName) {
      Alert.alert("Required", "Please enter your name to continue.");
      return;
    }

    setAuthLoading(true);
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    try {
      await registerUser({
        email: trimmedEmail,
        password: trimmedPassword,
        name: trimmedName,
        photoUri,
        mobile: mobile.trim(),
        inspirationMode,
        dataConsent,
        createdAt: Date.now(),
      });
      await setSyncEmail(trimmedEmail);
      await saveProfile({
        name: trimmedName,
        email: trimmedEmail,
        photoUri,
        mobile: mobile.trim(),
        inspirationMode,
        dataConsent,
        hasCompletedOnboarding: true,
        createdAt: Date.now(),
      });
      setAuthLoading(false);
      router.replace("/(tabs)");
    } catch (err: any) {
      if (err.status === 409) {
        try {
          const result = await loginUser(trimmedEmail, trimmedPassword);
          await setSyncEmail(trimmedEmail);
          const serverData = await pullSync(trimmedEmail);
          if (serverData) {
            await restoreFromServer(serverData);
          }
          await saveProfile({
            ...result.profile,
            hasCompletedOnboarding: true,
          });
          await AsyncStorage.setItem("@simplrr_walkthrough_done", "true");
          setAuthLoading(false);
          router.replace("/(tabs)");
          return;
        } catch (loginErr: any) {
          Alert.alert("Sign In Failed", loginErr.message || "Account exists but could not sign in. Check your password.");
          setAuthLoading(false);
          return;
        }
      }
      Alert.alert("Sign Up Failed", err.message || "Could not create account.");
      setAuthLoading(false);
    }
  };

  const launchLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const launchCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Camera access is required to take a photo.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const pickPhoto = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (Platform.OS === "web") {
      launchLibrary();
      return;
    }
    Alert.alert("Add Photo", "Choose a source", [
      { text: "Camera", onPress: launchCamera },
      { text: "Photo Library", onPress: launchLibrary },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const renderStep = ({ item, index }: { item: OnboardingStep; index: number }) => {
    if (item.id === "profile") {
      return (
        <ScrollView
          style={{ width: SCREEN_WIDTH }}
          contentContainerStyle={styles.profileScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.stepContent}>
            <Ionicons name={isSignIn ? "log-in" : item.icon} size={36} color={item.iconColor} style={styles.stepIcon} />
            <Text style={[styles.stepTitle, { color: colors.text, fontFamily: "Outfit_700Bold", fontSize: 26, marginBottom: 4 }]}>
              {isSignIn ? "Welcome back" : item.title}
            </Text>
            <Text style={[styles.stepSubtitle, { color: colors.textSecondary, fontFamily: "Outfit_500Medium", marginBottom: 10 }]}>
              {isSignIn ? "Sign in to sync your data" : item.subtitle}
            </Text>

            {!isSignIn && (
              <>
                <View style={styles.inspirationCards}>
                  <TouchableOpacity
                    style={[
                      styles.inspirationCard,
                      {
                        backgroundColor: inspirationMode === "quote" ? Colors.accent : colors.surface,
                        borderColor: inspirationMode === "quote" ? Colors.accent : colors.border,
                      },
                    ]}
                    onPress={() => {
                      setInspirationMode("quote");
                      if (Platform.OS !== "web") Haptics.selectionAsync();
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="chatbubble-ellipses"
                      size={20}
                      color={inspirationMode === "quote" ? "#FFFFFF" : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.inspirationLabel,
                        {
                          color: inspirationMode === "quote" ? "#FFFFFF" : colors.text,
                          fontFamily: "Outfit_600SemiBold",
                        },
                      ]}
                    >
                      Quotes
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.inspirationCard,
                      {
                        backgroundColor: inspirationMode === "verse" ? Colors.accent : colors.surface,
                        borderColor: inspirationMode === "verse" ? Colors.accent : colors.border,
                      },
                    ]}
                    onPress={() => {
                      setInspirationMode("verse");
                      if (Platform.OS !== "web") Haptics.selectionAsync();
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="book"
                      size={20}
                      color={inspirationMode === "verse" ? "#FFFFFF" : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.inspirationLabel,
                        {
                          color: inspirationMode === "verse" ? "#FFFFFF" : colors.text,
                          fontFamily: "Outfit_600SemiBold",
                        },
                      ]}
                    >
                      Bible Verses
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity onPress={pickPhoto} style={styles.photoContainer} activeOpacity={0.7}>
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.photoImage} />
                  ) : (
                    <View style={[styles.photoPlaceholder, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Ionicons name="camera" size={22} color={colors.textSecondary} />
                    </View>
                  )}
                  <Text style={[styles.photoLabel, { color: Colors.accent, fontFamily: "Outfit_500Medium" }]}>
                    {photoUri ? "Change Photo" : "Add Photo"}
                  </Text>
                </TouchableOpacity>

                <TextInput
                  style={[
                    styles.nameInput,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                      fontFamily: "Outfit_400Regular",
                    },
                  ]}
                  placeholder="What should we call you?"
                  placeholderTextColor={colors.textSecondary}
                  value={userName}
                  onChangeText={setUserName}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </>
            )}

            <TextInput
              style={[
                styles.nameInput,
                {
                  backgroundColor: colors.surface,
                  color: colors.text,
                  borderColor: colors.border,
                  fontFamily: "Outfit_400Regular",
                  marginTop: isSignIn ? 0 : 10,
                },
              ]}
              placeholder="Email address"
              placeholderTextColor={colors.textSecondary}
              value={userEmail}
              onChangeText={setUserEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />

            <TextInput
              style={[
                styles.nameInput,
                {
                  backgroundColor: colors.surface,
                  color: colors.text,
                  borderColor: colors.border,
                  fontFamily: "Outfit_400Regular",
                  marginTop: 10,
                },
              ]}
              placeholder="Password"
              placeholderTextColor={colors.textSecondary}
              value={userPassword}
              onChangeText={setUserPassword}
              secureTextEntry
              autoComplete="password"
              textContentType="password"
              returnKeyType={isSignIn ? "done" : "next"}
            />

            {isSignIn && (
              <TouchableOpacity
                onPress={() => {
                  setForgotEmail(userEmail);
                  setRecoveredPassword(null);
                  setShowForgot(true);
                  if (Platform.OS !== "web") Haptics.selectionAsync();
                }}
                style={styles.forgotLink}
                activeOpacity={0.7}
              >
                <Text style={[styles.forgotLinkText, { color: Colors.accent, fontFamily: "Outfit_400Regular" }]}>
                  Forgot password?
                </Text>
              </TouchableOpacity>
            )}

            {!isSignIn && (
              <>
                <TextInput
                  style={[
                    styles.nameInput,
                    {
                      backgroundColor: colors.surface,
                      color: colors.text,
                      borderColor: colors.border,
                      fontFamily: "Outfit_400Regular",
                      marginTop: 10,
                    },
                  ]}
                  placeholder="Mobile number (optional)"
                  placeholderTextColor={colors.textSecondary}
                  value={mobile}
                  onChangeText={setMobile}
                  keyboardType="phone-pad"
                  returnKeyType="done"
                />

                <TouchableOpacity
                  style={styles.consentRow}
                  onPress={() => {
                    setDataConsent(!dataConsent);
                    if (Platform.OS !== "web") Haptics.selectionAsync();
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[styles.consentCheckbox, {
                    backgroundColor: dataConsent ? Colors.accent : "transparent",
                    borderColor: dataConsent ? Colors.accent : colors.border,
                  }]}>
                    {dataConsent && <Ionicons name="checkmark" size={14} color="#fff" />}
                  </View>
                  <Text style={[styles.consentText, { color: colors.textSecondary, fontFamily: "Outfit_400Regular" }]}>
                    I consent to my data being stored securely for future cross-device sync.
                  </Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              onPress={() => {
                setIsSignIn(!isSignIn);
                if (Platform.OS !== "web") Haptics.selectionAsync();
              }}
              style={styles.authToggle}
              activeOpacity={0.7}
            >
              <Text style={[styles.authToggleText, { color: colors.textSecondary, fontFamily: "Outfit_400Regular" }]}>
                {isSignIn ? "Don't have an account? " : "Already have an account? "}
              </Text>
              <Text style={[styles.authToggleLink, { color: Colors.accent, fontFamily: "Outfit_600SemiBold" }]}>
                {isSignIn ? "Sign Up" : "Sign In"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      );
    }

    return (
      <View style={[styles.stepContainer, { width: SCREEN_WIDTH }]}>
        <View style={styles.stepContent}>
          <View style={[styles.iconCircle, { backgroundColor: item.iconColor + "18", borderWidth: 2.5, borderColor: item.iconColor }]}>
            <Ionicons name={item.icon} size={44} color={item.iconColor} />
          </View>
          <Text style={[styles.stepTitle, { color: colors.text, fontFamily: "Outfit_700Bold" }]}>
            {item.title}
          </Text>
          <Text style={[styles.stepSubtitle, { color: colors.textSecondary, fontFamily: "Outfit_500Medium" }]}>
            {item.subtitle}
          </Text>
          <Text style={[styles.stepDescription, { color: colors.textSecondary, fontFamily: "Outfit_400Regular" }]}>
            {item.description}
          </Text>
        </View>
      </View>
    );
  };

  const isLastStep = currentIndex === STEPS.length - 1;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Image
        source={require("@/assets/images/bg-mountain.jpg")}
        style={styles.bgImage}
        resizeMode="cover"
        fadeDuration={0}
      />
      <View style={[styles.topSpacer, { height: insets.top + (Platform.OS === "web" ? 67 : 0) }]} />

      <FlatList
        ref={flatListRef}
        data={STEPS}
        renderItem={renderStep}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
      />

      <View style={styles.paginationRow}>
        {STEPS.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i === currentIndex ? Colors.accent : colors.border,
                width: i === currentIndex ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      <View style={[styles.bottomArea, { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16 }]}>
        {isLastStep ? (
          <TouchableOpacity onPress={handleFinish} activeOpacity={0.8} disabled={authLoading}>
            <LinearGradient
              colors={authLoading ? ["#5a8ff5", "#4a7fe5"] : ["#0760FB", "#0550D8"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryButton}
            >
              <Text style={[styles.primaryButtonText, { fontFamily: "Outfit_700Bold" }]}>
                {authLoading ? "Please wait..." : isSignIn ? "Sign In" : "Start Simplrring"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : currentIndex === 0 ? (
          <TouchableOpacity onPress={goNext} activeOpacity={0.8}>
            <LinearGradient
              colors={["#0760FB", "#0550D8"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryButton}
            >
              <Text style={[styles.primaryButtonText, { fontFamily: "Outfit_700Bold" }]}>
                Let's Go!
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={goNext} activeOpacity={0.8}>
            <LinearGradient
              colors={["#0760FB", "#0550D8"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryButton}
            >
              <Text style={[styles.primaryButtonText, { fontFamily: "Outfit_700Bold" }]}>
                Continue
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>

      <Modal
        visible={showForgot}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForgot(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            {recoveredPassword === null ? (
              <>
                <Text style={[styles.modalTitle, { color: colors.text, fontFamily: "Outfit_700Bold" }]}>
                  Forgot Password?
                </Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary, fontFamily: "Outfit_400Regular" }]}>
                  Enter your email and we'll show your password.
                </Text>
                <TextInput
                  style={[styles.nameInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border, fontFamily: "Outfit_400Regular", marginTop: 16 }]}
                  placeholder="Your email address"
                  placeholderTextColor={colors.textSecondary}
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
                <TouchableOpacity
                  onPress={handleRecoverPassword}
                  activeOpacity={0.8}
                  disabled={forgotLoading}
                  style={{ marginTop: 14 }}
                >
                  <LinearGradient
                    colors={forgotLoading ? ["#5a8ff5", "#4a7fe5"] : ["#0760FB", "#0550D8"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.primaryButton}
                  >
                    <Text style={[styles.primaryButtonText, { fontFamily: "Outfit_700Bold" }]}>
                      {forgotLoading ? "Looking up..." : "Show My Password"}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowForgot(false)} style={{ marginTop: 14, alignItems: "center" }}>
                  <Text style={[styles.forgotLinkText, { color: colors.textSecondary, fontFamily: "Outfit_400Regular" }]}>Cancel</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={[styles.modalTitle, { color: colors.text, fontFamily: "Outfit_700Bold" }]}>
                  Your Password
                </Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary, fontFamily: "Outfit_400Regular" }]}>
                  Tap the password to copy it, then sign in.
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    Clipboard.setStringAsync(recoveredPassword);
                    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    Alert.alert("Copied!", "Your password has been copied to clipboard.");
                  }}
                  style={[styles.passwordBox, { backgroundColor: colors.background, borderColor: Colors.accent }]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.passwordText, { color: Colors.accent, fontFamily: "Outfit_600SemiBold" }]}>
                    {recoveredPassword}
                  </Text>
                  <Ionicons name="copy-outline" size={18} color={Colors.accent} style={{ marginLeft: 8 }} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setUserPassword(recoveredPassword);
                    setShowForgot(false);
                    setRecoveredPassword(null);
                  }}
                  activeOpacity={0.8}
                  style={{ marginTop: 14 }}
                >
                  <LinearGradient
                    colors={["#0760FB", "#0550D8"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.primaryButton}
                  >
                    <Text style={[styles.primaryButtonText, { fontFamily: "Outfit_700Bold" }]}>
                      Fill In & Sign In
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setShowForgot(false); setRecoveredPassword(null); }} style={{ marginTop: 14, alignItems: "center" }}>
                  <Text style={[styles.forgotLinkText, { color: colors.textSecondary, fontFamily: "Outfit_400Regular" }]}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bgImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.3,
  },
  topSpacer: {},
  stepContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  stepContent: {
    alignItems: "center",
    width: "100%",
    maxWidth: 360,
  },
  iconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28,
  },
  stepIcon: {
    marginBottom: 12,
  },
  stepTitle: {
    fontSize: 32,
    textAlign: "center",
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 18,
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 24,
  },
  stepDescription: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 8,
  },
  inspirationCards: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    marginBottom: 14,
    width: "100%",
  },
  inspirationCard: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    borderWidth: 1.5,
  },
  inspirationLabel: {
    fontSize: 13,
    textAlign: "center",
  },
  photoContainer: {
    alignItems: "center",
    marginBottom: 12,
  },
  photoImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  photoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  photoLabel: {
    fontSize: 13,
    marginTop: 6,
  },
  nameInput: {
    width: "100%",
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 15,
    borderWidth: 1,
  },
  consentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 12,
    width: "100%",
  },
  consentCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  consentText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: -0.1,
  },
  profileScrollContent: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 32,
    paddingTop: 8,
    paddingBottom: 120,
  },
  paginationRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    paddingVertical: 12,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  bottomArea: {
    paddingHorizontal: 32,
  },
  primaryButton: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
  },
  authToggle: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
    width: "100%",
  },
  authToggleText: {
    fontSize: 14,
  },
  authToggleLink: {
    fontSize: 14,
  },
  forgotLink: {
    alignSelf: "flex-end",
    marginTop: 8,
  },
  forgotLinkText: {
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    borderRadius: 20,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 22,
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  passwordBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginTop: 16,
  },
  passwordText: {
    fontSize: 20,
    letterSpacing: 1,
  },
});
