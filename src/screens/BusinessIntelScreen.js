import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import Header from "../components/Header";
import { EmptyState, LoadingState } from "../components/LoadingState";
import Screen from "../components/Screen";
import { getBootstrap } from "../api";
import { asArray } from "../utils";
import { colors, radii } from "../theme";

export default function BusinessIntelScreen({ session }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const payload = await getBootstrap({ lang: "english" });
      setItems(asArray(payload.digest?.premium_intel));
    } catch (error) {
      Alert.alert("Business intel failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <Screen>
      <Header
        title="Senior Analyst Report"
        subtitle="Policy changes, strategic signals, sectors, and recommendations"
        session={session}
      />
      {loading ? (
        <LoadingState />
      ) : items.length ? (
        items.map((item, index) => <IntelCard key={item.title || index} item={item} />)
      ) : (
        <EmptyState
          title="No premium intelligence"
          message="The backend did not return analyst reports in bootstrap data."
        />
      )}
    </Screen>
  );
}

function IntelCard({ item }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{item.title || item.headline || "Analyst Report"}</Text>
      {!!item.summary && <Text style={styles.summary}>{item.summary}</Text>}
      <List title="Policy Changes" items={item.policy_changes} />
      <List title="Strategic Signals" items={item.strategic_signals} />
      <List title="Recommendations" items={item.recommendations} />
      <View style={styles.sectors}>
        {asArray(item.affected_sectors).map((sector) => (
          <Text key={sector} style={styles.sector}>
            {sector}
          </Text>
        ))}
      </View>
    </View>
  );
}

function List({ title, items }) {
  const values = asArray(items);
  if (!values.length) return null;
  return (
    <View style={styles.list}>
      <Text style={styles.listTitle}>{title}</Text>
      {values.map((item, index) => (
        <Text key={`${title}-${index}`} style={styles.listItem}>
          {index + 1}. {String(item)}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: 15
  },
  title: {
    color: colors.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "900"
  },
  summary: {
    color: colors.muted,
    lineHeight: 21
  },
  list: {
    gap: 7
  },
  listTitle: {
    color: colors.gold,
    fontWeight: "900"
  },
  listItem: {
    color: colors.text,
    lineHeight: 20
  },
  sectors: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  sector: {
    color: colors.cyan,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.25)",
    borderRadius: radii.round,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontWeight: "800",
    fontSize: 12
  }
});
