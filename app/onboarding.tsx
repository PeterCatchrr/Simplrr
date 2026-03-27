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
  gradient: [string, string];
}

const STEPS: OnboardingStep[] = [
  {
    id: "welcome",
    title: "Simplrr",
    subtitle: "Less noise. More done.",
    description: "A beautifully simple task manager that gets out of your way.",
    icon: "checkmark-circle",
    iconColor: "#0760FB",
    gradient: ["#0760FB", "#7159FF"],
  },
  {
    id: "inbox",
    title: "Brain dump here.",
    subtitle: "We won't judge.",
    description:
      "Inbox catches every random thought so your head doesn't have to. Review later, panic never.",
    icon: "file-tray-full",
    iconColor: "#0760FB",
    gradient: ["#0760FB", "#0550D8"],
  },
  {
    id: "today",
    title: "Pick your battles.",
    subtitle: "Each morning, choose what matters.",
    description: "Three focus slots. No more decision fatigue.",
    icon: "star",
    iconColor: "#FFC734",
    gradient: ["#FFC734", "#FF9500"],
  },
  {
    id: "logbook",
    title: "Your victory lap.",
    subtitle: "Everything you finish lives here.",
    description: "Proof you're actually getting stuff done — every day.",
    icon: "checkmark-done-circle",
    iconColor: "#34C759",
    gradient: ["#34C759", "#30B050"],
  },
  {
    id: "profile",
    title: "One last thing",
    subtitle: "What fuels you?",
    description: "",
    icon: "sparkles",
    iconColor: "#7159FF",
    gradient: ["#7159FF", "#0760FB"],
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
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
        if (serverData) await restoreFromServer(serverData);
        await saveProfile({ ...result.profile, hasCompletedOnboarding: true });
        if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
          if (serverData) await restoreFromServer(serverData);
          await saveProfile({ ...result.profile, hasCompletedOnboarding: true });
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
    if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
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
    if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
  };

  const pickPhoto = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (Platform.OS === "web") { launchLibrary(); return; }
    Alert.alert("Add Photo", "Choose a source", [
      { text: "Camera", onPress: launchCamera },
      { text: "Photo Library", onPress: launchLibrary },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const glassCardBg = isDark ? "rgba(20,20,30,0.72)" : "rgba(255,255,255,0.78)";
  const inputBg = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)";
  const inputBorder = isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.10)";

  const renderStep = ({ item }: { item: OnboardingStep }) => {
    if (item.id === "welcome") {
      return (
        <View style={[styles.stepContainer, { width: SCREEN_WIDTH }]}>
          <View style={styles.welcomeContent}>
            <LinearGradient
              colors={item.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.welcomeIconCircle}
            >
              <Ionicons name="checkmark-circle" size={48} color="#fff" />
            </LinearGradient>
            <Text style={styles.welcomeApp}>Simplrr</Text>
            <Text style={styles.welcomeTagline}>Less noise. More done.</Text>
            <Text style={[styles.welcomeDesc, { color: isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.5)" }]}>
              A beautifully simple task manager{"\n"}that gets out of your way.
            </Text>
          </View>
        </View>
      );
    }

    if (item.id === "profile") {
      return (
        <ScrollView
          style={{ width: SCREEN_WIDTH }}
          contentContainerStyle={styles.profileScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.glassCard, { backgroundColor: glassCardBg }]}>
            <View style={styles.profileHeader}>
              <LinearGradient
                colors={item.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.profileIconCircle}
              >
                <Ionicons name={isSignIn ? "log-in" : "sparkles"} size={22} color="#fff" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  {isSignIn ? "Welcome back" : "Almost there"}
                </Text>
                <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                  {isSignIn ? "Sign in to sync your data" : "Create your account"}
                </Text>
              </View>
            </View>

            {!isSignIn && (
              <>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Daily Inspiration</Text>
                <View style={styles.inspirationCards}>
                  {([
                    { key: "quote", label: "Quotes", icon: "chatbubble-ellipses" },
                    { key: "verse", label: "Bible Verses", icon: "book" },
                  ] as const).map((opt) => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.inspirationCard,
                        {
                          backgroundColor: inspirationMode === opt.key ? Colors.accent : inputBg,
                          borderColor: inspirationMode === opt.key ? Colors.accent : inputBorder,
                        },
                      ]}
                      onPress={() => {
                        setInspirationMode(opt.key);
                        if (Platform.OS !== "web") Haptics.selectionAsync();
                      }}
                      activeOpacity={0.75}
                    >
                      <Ionicons
                        name={opt.icon}
                        size={17}
                        color={inspirationMode === opt.key ? "#fff" : colors.textSecondary}
                      />
                      <Text style={[
                        styles.inspirationLabel,
                        { color: inspirationMode === opt.key ? "#fff" : colors.text, fontFamily: "Outfit_600SemiBold" },
                      ]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Profile Photo</Text>
                <TouchableOpacity onPress={pickPhoto} style={styles.photoRow} activeOpacity={0.7}>
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={styles.photoImage} />
                  ) : (
                    <View style={[styles.photoPlaceholder, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                      <Ionicons name="camera" size={20} color={colors.textSecondary} />
                    </View>
                  )}
                  <Text style={[styles.photoLabel, { color: Colors.accent, fontFamily: "Outfit_500Medium" }]}>
                    {photoUri ? "Change Photo" : "Add a photo"}
                  </Text>
                </TouchableOpacity>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Your name</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: inputBg, color: colors.text, borderColor: inputBorder }]}
                  placeholder="What should we call you?"
                  placeholderTextColor={colors.textSecondary}
                  value={userName}
                  onChangeText={setUserName}
                  autoCapitalize="words"
                  returnKeyType="next"
                />
              </>
            )}

            <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: isSignIn ? 0 : 10 }]}>Email</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, color: colors.text, borderColor: inputBorder }]}
              placeholder="your@email.com"
              placeholderTextColor={colors.textSecondary}
              value={userEmail}
              onChangeText={setUserEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />

            <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 10 }]}>Password</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, color: colors.text, borderColor: inputBorder }]}
              placeholder="Choose a password"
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
                activeOpacity={0.7}
                style={styles.forgotLink}
              >
                <Text style={{ color: Colors.accent, fontSize: 13, fontFamily: "Outfit_400Regular" }}>
                  Forgot password?
                </Text>
              </TouchableOpacity>
            )}

            {!isSignIn && (
              <>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 10 }]}>Mobile (optional)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: inputBg, color: colors.text, borderColor: inputBorder }]}
                  placeholder="Your phone number"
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
                    borderColor: dataConsent ? Colors.accent : inputBorder,
                  }]}>
                    {dataConsent && <Ionicons name="checkmark" size={13} color="#fff" />}
                  </View>
                  <Text style={[styles.consentText, { color: colors.textSecondary }]}>
                    I consent to my data being stored securely for cross-device sync.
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
              <Text style={[{ color: colors.textSecondary, fontSize: 13, fontFamily: "Outfit_400Regular" }]}>
                {isSignIn ? "Don't have an account? " : "Already have an account? "}
                <Text style={{ color: Colors.accent, fontFamily: "Outfit_600SemiBold" }}>
                  {isSignIn ? "Sign Up" : "Sign In"}
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      );
    }

    return (
      <View style={[styles.stepContainer, { width: SCREEN_WIDTH }]}>
        <View style={[styles.glassCard, { backgroundColor: glassCardBg }]}>
          <LinearGradient
            colors={item.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.featureIconCircle}
          >
            <Ionicons name={item.icon} size={36} color="#fff" />
          </LinearGradient>
          <Text style={[styles.cardTitle, { color: colors.text, fontSize: 26, marginTop: 16, marginBottom: 6 }]}>
            {item.title}
          </Text>
          <Text style={[styles.cardSubtitle, { color: Colors.accent, marginBottom: 10 }]}>
            {item.subtitle}
          </Text>
          <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
            {item.description}
          </Text>
        </View>
      </View>
    );
  };

  const isLastStep = currentIndex === STEPS.length - 1;
  const currentStep = STEPS[currentIndex];

  return (
    <View style={styles.container}>
      <Image
        source={require("@/assets/images/bg-mountain.jpg")}
        style={styles.bgImage}
        resizeMode="cover"
        fadeDuration={0}
      />
      <LinearGradient
        colors={["rgba(0,0,0,0.18)", "rgba(0,0,0,0.48)", "rgba(0,0,0,0.72)"]}
        style={[StyleSheet.absoluteFillObject, { pointerEvents: "none" }]}
      />

      <View style={{ height: insets.top + (Platform.OS === "web" ? 67 : 0) + 8 }} />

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
                backgroundColor: i === currentIndex ? "#fff" : "rgba(255,255,255,0.35)",
                width: i === currentIndex ? 24 : 7,
              },
            ]}
          />
        ))}
      </View>

      <View style={[styles.bottomArea, { paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 8 }]}>
        {isLastStep ? (
          <TouchableOpacity onPress={handleFinish} activeOpacity={0.85} disabled={authLoading}>
            <LinearGradient
              colors={authLoading ? ["#5a8ff5", "#4a7fe5"] : ["#0760FB", "#7159FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryButton}
            >
              {!authLoading && <Ionicons name={isSignIn ? "log-in-outline" : "checkmark-circle-outline"} size={20} color="#fff" style={{ marginRight: 8 }} />}
              <Text style={styles.primaryButtonText}>
                {authLoading ? "Please wait…" : isSignIn ? "Sign In" : "Start Simplrring"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : currentIndex === 0 ? (
          <TouchableOpacity onPress={goNext} activeOpacity={0.85}>
            <LinearGradient
              colors={["#0760FB", "#7159FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>Get Started</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 8 }} />
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={goNext} activeOpacity={0.85}>
            <LinearGradient
              colors={["#0760FB", "#7159FF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>Continue</Text>
              <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 8 }} />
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
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  Forgot Password?
                </Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  Enter your email and we'll show your password.
                </Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text, borderColor: colors.border, marginTop: 16 }]}
                  placeholder="Your email address"
                  placeholderTextColor={colors.textSecondary}
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
                <TouchableOpacity onPress={handleRecoverPassword} activeOpacity={0.85} disabled={forgotLoading} style={{ marginTop: 14 }}>
                  <LinearGradient
                    colors={forgotLoading ? ["#5a8ff5", "#4a7fe5"] : ["#0760FB", "#7159FF"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.primaryButton}
                  >
                    <Text style={styles.primaryButtonText}>
                      {forgotLoading ? "Looking up…" : "Show My Password"}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowForgot(false)} style={{ marginTop: 14, alignItems: "center" }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 14, fontFamily: "Outfit_400Regular" }}>Cancel</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Your Password</Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  Tap the password to copy it, then sign in.
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    Clipboard.setStringAsync(recoveredPassword);
                    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    Alert.alert("Copied!", "Your password has been copied to clipboard.");
                  }}
                  style={[styles.passwordBox, { backgroundColor: colors.surfaceSecondary, borderColor: Colors.accent }]}
                  activeOpacity={0.7}
                >
                  <Text style={{ color: Colors.accent, fontSize: 18, fontFamily: "Outfit_600SemiBold" }}>
                    {recoveredPassword}
                  </Text>
                  <Ionicons name="copy-outline" size={18} color={Colors.accent} style={{ marginLeft: 8 }} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { setUserPassword(recoveredPassword); setShowForgot(false); setRecoveredPassword(null); }}
                  activeOpacity={0.85}
                  style={{ marginTop: 14 }}
                >
                  <LinearGradient
                    colors={["#0760FB", "#7159FF"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.primaryButton}
                  >
                    <Text style={styles.primaryButtonText}>Fill In & Sign In</Text>
                  </LinearGradient>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setShowForgot(false); setRecoveredPassword(null); }} style={{ marginTop: 14, alignItems: "center" }}>
                  <Text style={{ color: colors.textSecondary, fontSize: 14, fontFamily: "Outfit_400Regular" }}>Close</Text>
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
    backgroundColor: "#0a0f1a",
  },
  bgImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.55,
  },
  stepContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  welcomeContent: {
    alignItems: "center",
    paddingHorizontal: 16,
  },
  welcomeIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    shadowColor: "#0760FB",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  welcomeApp: {
    fontSize: 48,
    fontFamily: "Outfit_700Bold",
    color: "#fff",
    letterSpacing: -1,
    marginBottom: 8,
  },
  welcomeTagline: {
    fontSize: 20,
    fontFamily: "Outfit_500Medium",
    color: "rgba(255,255,255,0.85)",
    marginBottom: 16,
    letterSpacing: 0.2,
  },
  welcomeDesc: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  glassCard: {
    width: "100%",
    borderRadius: 28,
    padding: 28,
    overflow: "hidden",
  },
  featureIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cardTitle: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
    letterSpacing: -0.5,
  },
  cardSubtitle: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    marginBottom: 8,
  },
  cardDesc: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    lineHeight: 22,
  },
  profileScrollContent: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 20,
  },
  profileIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Outfit_700Bold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  inspirationCards: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  inspirationCard: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    borderWidth: 1.5,
  },
  inspirationLabel: {
    fontSize: 13,
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 16,
  },
  photoImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  photoPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
  },
  photoLabel: {
    fontSize: 14,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    marginBottom: 0,
  },
  forgotLink: {
    marginTop: 10,
    alignSelf: "flex-end",
  },
  consentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 14,
  },
  consentCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 1,
  },
  consentText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    lineHeight: 18,
  },
  authToggle: {
    marginTop: 16,
    alignItems: "center",
  },
  paginationRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    paddingVertical: 12,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  bottomArea: {
    paddingHorizontal: 24,
    gap: 12,
  },
  primaryButton: {
    borderRadius: 18,
    paddingVertical: 17,
    paddingHorizontal: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0760FB",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 17,
    fontFamily: "Outfit_700Bold",
    letterSpacing: 0.2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    borderRadius: 24,
    padding: 28,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    marginBottom: 6,
    textAlign: "center",
  },
  modalSubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  passwordBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginTop: 16,
  },
});
