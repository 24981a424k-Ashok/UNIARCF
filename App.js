import React, { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import BottomTabs from "./src/components/BottomTabs";
import { LoadingState } from "./src/components/LoadingState";
import Screen from "./src/components/Screen";
import BusinessIntelScreen from "./src/screens/BusinessIntelScreen";
import CrystalBallScreen from "./src/screens/CrystalBallScreen";
import DashboardScreen from "./src/screens/DashboardScreen";
import HistoryScreen from "./src/screens/HistoryScreen";
import LoginScreen from "./src/screens/LoginScreen";
import MockTestScreen from "./src/screens/MockTestScreen";
import PersonalAgentScreen from "./src/screens/PersonalAgentScreen";
import SavedScreen from "./src/screens/SavedScreen";
import StudentNewsScreen from "./src/screens/StudentNewsScreen";
import UniverseScreen from "./src/screens/UniverseScreen";
import { colors } from "./src/theme";

export default function App() {
  const [session, setSession] = useState(null);
  const [active, setActive] = useState("login");
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem("uniarc.session")
      .then((value) => {
        if (value) {
          const stored = JSON.parse(value);
          setSession(stored);
          setActive("dashboard");
        }
      })
      .catch(() => {})
      .finally(() => setBooting(false));
  }, []);

  async function handleSignedIn(nextSession) {
    setSession(nextSession);
    setActive("dashboard");
  }

  async function signOut() {
    await AsyncStorage.removeItem("uniarc.session");
    setSession(null);
    setActive("login");
  }

  function navigate(screen) {
    setActive(screen);
  }

  function renderScreen() {
    if (!session || active === "login") {
      return <LoginScreen onSignedIn={handleSignedIn} navigate={navigate} />;
    }

    const props = { session, navigate, onSignOut: signOut };
    switch (active) {
      case "students":
        return <StudentNewsScreen {...props} />;
      case "agent":
        return <PersonalAgentScreen {...props} />;
      case "universe":
        return <UniverseScreen {...props} />;
      case "saved":
        return <SavedScreen {...props} />;
      case "history":
        return <HistoryScreen {...props} />;
      case "mock":
        return <MockTestScreen {...props} />;
      case "intel":
        return <BusinessIntelScreen {...props} />;
      case "crystal":
        return <CrystalBallScreen {...props} />;
      case "dashboard":
      default:
        return <DashboardScreen {...props} />;
    }
  }

  if (booting) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.safe}>
          <StatusBar style="light" />
          <Screen>
            <LoadingState label="Starting UNI ARC..." />
          </Screen>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe}>
        <StatusBar style="light" />
        {renderScreen()}
        {session && active !== "login" && (
          <BottomTabs active={active} onChange={setActive} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg
  }
});
