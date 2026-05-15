import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Header from "../components/Header";
import { EmptyState, LoadingState } from "../components/LoadingState";
import Screen from "../components/Screen";
import { getGeoPrediction } from "../api";
import { asArray } from "../utils";
import { colors, radii } from "../theme";

export default function CrystalBallScreen({ session }) {
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setPayload(await getGeoPrediction());
    } catch (error) {
      Alert.alert("Forecast failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const predictions = asArray(
    payload?.predictions || payload?.items || payload?.forecast || payload?.data
  );

  return (
    <Screen>
      <Header
        title="Crystal Ball"
        subtitle="AI geopolitical forecast and risk signals"
        session={session}
      />
      <TouchableOpacity style={styles.primary} onPress={load}>
        <Text style={styles.primaryText}>Refresh forecast</Text>
      </TouchableOpacity>
      {loading ? (
        <LoadingState label="Reading forecast..." />
      ) : predictions.length ? (
        predictions.map((item, index) => (
          <View key={item.title || item.region || index} style={styles.card}>
            <Text style={styles.title}>
              {item.title || item.region || item.event || `Forecast ${index + 1}`}
            </Text>
            <Text style={styles.summary}>
              {item.summary || item.prediction || item.description || String(item)}
            </Text>
            {!!item.probability && (
              <Text style={styles.meta}>Probability: {item.probability}</Text>
            )}
            {!!item.timeframe && <Text style={styles.meta}>Timeframe: {item.timeframe}</Text>}
          </View>
        ))
      ) : payload ? (
        <View style={styles.card}>
          <Text style={styles.summary}>
            {payload.summary || payload.response || JSON.stringify(payload, null, 2)}
          </Text>
        </View>
      ) : (
        <EmptyState message="No forecast data returned yet." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 50,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blue
  },
  primaryText: {
    color: colors.white,
    fontWeight: "900"
  },
  card: {
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: 15
  },
  title: {
    color: colors.text,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: "900"
  },
  summary: {
    color: colors.text,
    lineHeight: 21
  },
  meta: {
    color: colors.gold,
    fontWeight: "900"
  }
});
