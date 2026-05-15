import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, radii } from "../theme";

export default function Header({
  title,
  subtitle,
  session,
  rightLabel,
  onRightPress
}) {
  const initial = (session?.displayName || session?.email || "G")
    .slice(0, 1)
    .toUpperCase();

  return (
    <View style={styles.header}>
      <View style={styles.copy}>
        <Text style={styles.kicker}>UNI ARC</Text>
        <Text style={styles.title}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      <View style={styles.right}>
        {rightLabel && (
          <TouchableOpacity style={styles.action} onPress={onRightPress}>
            <Text style={styles.actionText}>{rightLabel}</Text>
          </TouchableOpacity>
        )}
        {session?.photoURL ? (
          <Image source={{ uri: session.photoURL }} style={styles.avatar} />
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 14
  },
  copy: {
    flex: 1
  },
  kicker: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.4
  },
  title: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.muted,
    marginTop: 4,
    lineHeight: 20
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  action: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.round,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  actionText: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 12
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.cardAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  avatarText: {
    color: colors.text,
    fontWeight: "900"
  }
});
