import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, radii } from "../theme";

export function LoadingState({ label = "Loading intelligence..." }) {
  return (
    <View style={styles.box}>
      <ActivityIndicator color={colors.blue} />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title = "Nothing here yet", message }) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>{title}</Text>
      {!!message && <Text style={styles.text}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: radii.md,
    padding: 18,
    gap: 10,
    alignItems: "center"
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800"
  },
  text: {
    color: colors.muted,
    textAlign: "center"
  }
});
