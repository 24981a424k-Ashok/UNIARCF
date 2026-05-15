import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Screen from "../components/Screen";
import { LoadingState } from "../components/LoadingState";
import { getBootstrap, loginWithToken, sendOtp, verifyOtp } from "../api";
import {
  createEmailAccount,
  ensureFirebaseAuth,
  signInCustom,
  signInEmail,
  signInFacebook,
  signInGoogle,
  signOutFirebase
} from "../firebase";
import { colors, radii, shadow } from "../theme";

const bgImage = require("../../static/cyber_bg.png");

export default function LoginScreen({ onSignedIn, navigate }) {
  const [mode, setMode] = useState("signin");
  const [authMode, setAuthMode] = useState("email");
  const [firebaseConfig, setFirebaseConfig] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(true);
  const [bootstrapError, setBootstrapError] = useState("");
  const [authStatus, setAuthStatus] = useState("");
  const [countryCode, setCountryCode] = useState("+91"); // Default to India
  const [showCountries, setShowCountries] = useState(false);

  const COUNTRIES = [
    { name: "India", code: "+91", flag: "🇮🇳" },
    { name: "USA", code: "+1", flag: "🇺🇸" },
    { name: "UK", code: "+44", flag: "🇬🇧" },
    { name: "Canada", code: "+1", flag: "🇨🇦" },
    { name: "Australia", code: "+61", flag: "🇦🇺" },
    { name: "UAE", code: "+971", flag: "🇦🇪" },
    { name: "Singapore", code: "+65", flag: "🇸🇬" },
  ];

  useEffect(() => {
    let mounted = true;
    getBootstrap({ lang: "english" })
      .then((data) => {
        if (mounted) {
          setFirebaseConfig(data.firebase_config || {});
          setBootstrapError("");
        }
      })
      .catch((error) => {
        if (mounted) setBootstrapError(error.message);
      })
      .finally(() => mounted && setBooting(false));
    return () => {
      mounted = false;
    };
  }, []);

  const auth = useMemo(() => {
    if (!firebaseConfig?.apiKey) return null;
    try {
      return ensureFirebaseAuth(firebaseConfig);
    } catch (error) {
      return null;
    }
  }, [firebaseConfig]);

  async function persistSession(session) {
    await AsyncStorage.setItem("uniarc.session", JSON.stringify(session));
    onSignedIn(session);
    navigate("dashboard");
  }

  async function handleEmailAuth() {
    if (!auth) {
      Alert.alert(
        "Email sign in unavailable",
        "Firebase settings were not returned by the backend."
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      Alert.alert("Missing details", "Enter your email and password.");
      return;
    }
    if (mode === "signup" && password.length < 6) {
      Alert.alert("Password too short", "Use at least 6 characters.");
      return;
    }

    setLoading(true);
    setAuthStatus(
      mode === "signup" ? "Creating your account..." : "Checking your account..."
    );
    let signedIn = false;

    try {
      if (mode === "signup") {
        await createEmailAccount(auth, cleanEmail, password);
        setMode("signin");
        setPassword("");
        Alert.alert(
          "Check your inbox",
          "Verification email sent. Verify it before signing in."
        );
        return;
      }

      const result = await signInEmail(auth, cleanEmail, password);
      if (!result.user.emailVerified) {
        await signOutFirebase(auth);
        Alert.alert("Verify email", "Please verify your email before signing in.");
        return;
      }

      setAuthStatus("Opening your dashboard...");
      const idToken = await result.user.getIdToken();
      const login = await loginWithToken(idToken);
      if (login.status !== "success") {
        throw new Error(login.message || "Server refused the login token.");
      }

      await persistSession({
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName || result.user.email,
        photoURL: result.user.photoURL || "",
        provider: "email"
      });
      signedIn = true;
    } catch (error) {
      Alert.alert("Sign in failed", friendlyAuthError(error));
    } finally {
      if (!signedIn) {
        setLoading(false);
        setAuthStatus("");
      }
    }
  }

  async function handlePhoneAuth() {
    let cleanPhone = phone.trim();
    if (!cleanPhone) {
      Alert.alert("Phone required", "Enter your phone number.");
      return;
    }

    // Auto-prefix if missing '+'
    if (!cleanPhone.startsWith("+")) {
      // Remove leading 0 if present
      if (cleanPhone.startsWith("0")) {
        cleanPhone = cleanPhone.substring(1);
      }
      cleanPhone = countryCode + cleanPhone;
    }

    setLoading(true);
    setAuthStatus(otpSent ? "Verifying your code..." : "Sending OTP...");
    let signedIn = false;

    try {
      if (!otpSent) {
        const sent = await sendOtp(cleanPhone);
        if (sent.status && sent.status !== "success") {
          throw new Error(sent.message || "Could not send OTP.");
        }
        setOtpSent(true);
        Alert.alert("Code sent", "Enter the verification code to continue.");
        return;
      }

      if (!otp.trim()) {
        Alert.alert("OTP required", "Enter the verification code.");
        return;
      }

      const data = await verifyOtp(cleanPhone, otp.trim());
      if (data.status !== "success") {
        throw new Error(data.message || "OTP verification failed.");
      }

      if (auth && data.custom_token) {
        try {
          await signInCustom(auth, data.custom_token);
        } catch (error) {
          // Native session can continue when a dev Firebase token is misconfigured.
        }
      }

      await persistSession({
        uid: data.firebase_uid || cleanPhone,
        phone: cleanPhone,
        displayName: cleanPhone,
        provider: "phone"
      });
      signedIn = true;
    } catch (error) {
      Alert.alert("Phone sign in failed", error.message);
    } finally {
      if (!signedIn) {
        setLoading(false);
        setAuthStatus("");
      }
    }
  }

  async function handleSocialAuth(providerName) {
    if (!auth) {
      Alert.alert(
        "Sign in unavailable",
        "Firebase settings were not returned by the backend."
      );
      return;
    }

    setLoading(true);
    setAuthStatus(`Connecting to ${providerName}...`);
    let signedIn = false;

    try {
      const signInFn = providerName === "Google" ? signInGoogle : signInFacebook;
      const result = await signInFn(auth);
      
      setAuthStatus("Opening your dashboard...");
      const idToken = await result.user.getIdToken();
      const login = await loginWithToken(idToken);
      
      if (login.status !== "success") {
        throw new Error(login.message || "Server refused the login token.");
      }

      await persistSession({
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName || result.user.email,
        photoURL: result.user.photoURL || "",
        provider: providerName.toLowerCase()
      });
      signedIn = true;
    } catch (error) {
      if (error.code !== "auth/popup-closed-by-user") {
        Alert.alert(`${providerName} sign in failed`, friendlyAuthError(error));
      }
    } finally {
      if (!signedIn) {
        setLoading(false);
        setAuthStatus("");
      }
    }
  }

  async function continueAsGuest() {
    if (loading) return;

    setLoading(true);
    setAuthStatus("Opening guest mode...");
    let signedIn = false;

    try {
      await persistSession({
        uid: "",
        displayName: "Guest",
        provider: "guest",
        guest: true
      });
      signedIn = true;
    } catch (error) {
      Alert.alert("Guest mode failed", error.message);
    } finally {
      if (!signedIn) {
        setLoading(false);
        setAuthStatus("");
      }
    }
  }

  function changeAuthMode(nextMode) {
    if (loading || nextMode === authMode) return;
    setAuthMode(nextMode);
    setAuthStatus("");
    if (nextMode === "email") {
      setOtpSent(false);
      setOtp("");
    }
  }

  function changeEmailMode(nextMode) {
    if (loading || nextMode === mode) return;
    setMode(nextMode);
    setAuthStatus("");
  }

  function updatePhone(value) {
    setPhone(value);
    if (otpSent) {
      setOtpSent(false);
      setOtp("");
    }
  }

  if (booting) {
    return (
      <Screen>
        <LoadingState label="Preparing secure sign in..." />
      </Screen>
    );
  }

  const emailUnavailable = authMode === "email" && !auth;
  const emailButtonLabel = mode === "signup" ? "Create account" : "Sign in";
  const emailBusyLabel =
    mode === "signup" ? "Creating account..." : "Signing in...";

  return (
    <ImageBackground source={bgImage} style={styles.bg} imageStyle={styles.bgImage}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboard}
      >
        <Screen contentStyle={styles.screen}>
          <View style={styles.shell}>
            <View style={styles.hero}>
              <Text style={styles.brand}>UNI ARC</Text>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>
                Sign in to sync your AI news feed, student updates, saved
                reports, and personal agent.
              </Text>
            </View>

            <View style={styles.card}>
              <View style={styles.authTabs}>
                <AuthTab
                  label="Email"
                  active={authMode === "email"}
                  disabled={loading}
                  onPress={() => changeAuthMode("email")}
                />
                <AuthTab
                  label="Phone OTP"
                  active={authMode === "phone"}
                  disabled={loading}
                  onPress={() => changeAuthMode("phone")}
                />
              </View>

              {!!bootstrapError && (
                <Notice
                  title="Limited sign in"
                  message="Email settings did not load. Phone and guest mode remain available."
                />
              )}

              {!!authStatus && (
                <View style={styles.statusRow}>
                  <ActivityIndicator color={colors.blue} size="small" />
                  <Text style={styles.statusText}>{authStatus}</Text>
                </View>
              )}

              {authMode === "email" ? (
                <View style={styles.form}>
                  <View style={styles.modeTabs}>
                    <AuthTab
                      label="Sign in"
                      active={mode === "signin"}
                      disabled={loading}
                      onPress={() => changeEmailMode("signin")}
                    />
                    <AuthTab
                      label="Create account"
                      active={mode === "signup"}
                      disabled={loading}
                      onPress={() => changeEmailMode("signup")}
                    />
                  </View>

                  <TextInput
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading && !emailUnavailable}
                    keyboardType="email-address"
                    placeholder="example@gmail.com"
                    placeholderTextColor={colors.faint}
                    value={email}
                    onChangeText={setEmail}
                    style={[styles.input, emailUnavailable && styles.disabledInput]}
                  />
                  <TextInput
                    editable={!loading && !emailUnavailable}
                    secureTextEntry
                    placeholder="Password"
                    placeholderTextColor={colors.faint}
                    value={password}
                    onChangeText={setPassword}
                    style={[styles.input, emailUnavailable && styles.disabledInput]}
                  />

                  {emailUnavailable && (
                    <Text style={styles.helperText}>
                      Email sign in is waiting for backend Firebase settings.
                    </Text>
                  )}

                  <PrimaryButton
                    disabled={loading || emailUnavailable}
                    loading={loading}
                    label={emailButtonLabel}
                    busyLabel={emailBusyLabel}
                    onPress={handleEmailAuth}
                  />
                </View>
              ) : (
                <View style={styles.form}>
                  <View style={styles.phoneInputRow}>
                    <TouchableOpacity 
                      style={styles.countryPicker}
                      onPress={() => setShowCountries(!showCountries)}
                    >
                      <Text style={styles.countryText}>
                        {COUNTRIES.find(c => c.code === countryCode)?.flag} {countryCode}
                      </Text>
                    </TouchableOpacity>
                    <TextInput
                      editable={!loading}
                      keyboardType="phone-pad"
                      placeholder="9876543210"
                      placeholderTextColor={colors.faint}
                      value={phone}
                      onChangeText={updatePhone}
                      style={[styles.input, { flex: 1 }]}
                    />
                  </View>

                  {showCountries && (
                    <View style={styles.countryList}>
                      {COUNTRIES.map((c) => (
                        <TouchableOpacity 
                          key={c.name} 
                          style={styles.countryItem}
                          onPress={() => {
                            setCountryCode(c.code);
                            setShowCountries(false);
                          }}
                        >
                          <Text style={styles.countryItemText}>{c.flag} {c.name} ({c.code})</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  {otpSent && (
                    <TextInput
                      editable={!loading}
                      keyboardType="number-pad"
                      placeholder="Verification code"
                      placeholderTextColor={colors.faint}
                      value={otp}
                      onChangeText={setOtp}
                      style={styles.input}
                    />
                  )}
                  <PrimaryButton
                    disabled={loading}
                    loading={loading}
                    label={otpSent ? "Verify OTP" : "Send OTP"}
                    busyLabel={otpSent ? "Verifying..." : "Sending..."}
                    onPress={handlePhoneAuth}
                  />
                </View>
              )}

              <View style={styles.divider}>
                <View style={styles.line} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.line} />
              </View>

              <View style={styles.socialRow}>
                <SocialButton
                  label="Continue with Google"
                  disabled={loading}
                  onPress={() => handleSocialAuth("Google")}
                />
                <SocialButton
                  label="Continue with Facebook"
                  disabled={loading}
                  onPress={() => handleSocialAuth("Facebook")}
                />
              </View>

              <TouchableOpacity
                disabled={loading}
                style={[styles.ghost, loading && styles.disabled]}
                onPress={continueAsGuest}
              >
                <Text style={styles.ghostText}>Continue as guest</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Screen>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

function AuthTab({ label, active, disabled, onPress }) {
  return (
    <TouchableOpacity
      disabled={disabled || active}
      onPress={onPress}
      style={[styles.tabButton, active && styles.tabActive, disabled && styles.disabled]}
    >
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function PrimaryButton({ label, busyLabel, loading, disabled, onPress }) {
  return (
    <TouchableOpacity
      disabled={disabled}
      style={[styles.primary, disabled && styles.disabled]}
      onPress={onPress}
    >
      {loading && <ActivityIndicator color={colors.white} size="small" />}
      <Text style={styles.primaryText}>{loading ? busyLabel : label}</Text>
    </TouchableOpacity>
  );
}

function SocialButton({ label, disabled, onPress }) {
  return (
    <TouchableOpacity
      disabled={disabled}
      style={[styles.socialButton, disabled && styles.disabled]}
      onPress={onPress}
    >
      <Text style={styles.socialButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}

function Notice({ title, message }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeTitle}>{title}</Text>
      <Text style={styles.noticeText}>{message}</Text>
    </View>
  );
}

function friendlyAuthError(error) {
  const message = String(error?.message || "Please try again.");
  const known = [
    ["auth/invalid-credential", "Email or password is incorrect."],
    ["auth/invalid-email", "Enter a valid email address."],
    ["auth/user-not-found", "No account exists for this email."],
    ["auth/wrong-password", "Email or password is incorrect."],
    ["auth/email-already-in-use", "An account already exists for this email."],
    ["auth/network-request-failed", "Network connection failed. Try again."]
  ];
  const match = known.find(([key]) => message.includes(key));
  if (match) return match[1];
  return (
    message
      .replace(/^Firebase:\s*/i, "")
      .replace(/\s*\(auth\/[^)]+\)\.?/g, "")
      .trim() || "Please try again."
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    backgroundColor: colors.bg
  },
  bgImage: {
    opacity: 0.32
  },
  keyboard: {
    flex: 1
  },
  screen: {
    flexGrow: 1,
    justifyContent: "center"
  },
  shell: {
    gap: 20
  },
  hero: {
    gap: 8
  },
  brand: {
    color: colors.cyan,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 2
  },
  title: {
    color: colors.text,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.muted,
    lineHeight: 21,
    maxWidth: 460
  },
  card: {
    backgroundColor: "rgba(5, 8, 22, 0.95)",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: 18,
    gap: 16,
    ...shadow
  },
  authTabs: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.72)"
  },
  modeTabs: {
    flexDirection: "row",
    gap: 8
  },
  tabButton: {
    flex: 1,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    paddingHorizontal: 10
  },
  tabActive: {
    backgroundColor: colors.blue
  },
  tabText: {
    color: colors.muted,
    fontWeight: "900",
    fontSize: 13
  },
  tabTextActive: {
    color: colors.white
  },
  form: {
    gap: 12
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    color: colors.text,
    backgroundColor: colors.panel
  },
  phoneInputRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center"
  },
  countryPicker: {
    minHeight: 52,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.panel,
    justifyContent: "center",
    alignItems: "center"
  },
  countryText: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 14
  },
  countryList: {
    backgroundColor: colors.panel,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: 200,
    overflow: "hidden"
  },
  countryItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)"
  },
  countryItemText: {
    color: colors.text,
    fontSize: 14
  },
  disabledInput: {
    opacity: 0.62
  },
  primary: {
    minHeight: 52,
    flexDirection: "row",
    gap: 8,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blue
  },
  disabled: {
    opacity: 0.68
  },
  primaryText: {
    color: colors.white,
    fontWeight: "900"
  },
  helperText: {
    color: colors.gold,
    lineHeight: 19,
    fontSize: 12,
    fontWeight: "700"
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 38,
    borderRadius: radii.sm,
    backgroundColor: "rgba(59, 130, 246, 0.1)",
    paddingHorizontal: 12
  },
  statusText: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 12
  },
  notice: {
    gap: 3,
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
    paddingLeft: 10
  },
  noticeTitle: {
    color: colors.gold,
    fontWeight: "900"
  },
  noticeText: {
    color: colors.muted,
    lineHeight: 19,
    fontSize: 12
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border
  },
  dividerText: {
    color: colors.faint,
    fontWeight: "800",
    fontSize: 12
  },
  socialRow: {
    gap: 10
  },
  socialButton: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)"
  },
  socialButtonText: {
    color: colors.text,
    fontWeight: "900"
  },
  ghost: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center"
  },
  ghostText: {
    color: colors.text,
    fontWeight: "900"
  }
});
