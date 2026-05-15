import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, radii, shadow } from "../theme";

export const NAV_ITEMS = [
  { key: "dashboard", label: "Home" },
  { key: "students", label: "Students" },
  { key: "agent", label: "Agent" },
  { key: "universe", label: "Universe" },
  { key: "saved", label: "Saved" },
  { key: "history", label: "History" },
  { key: "mock", label: "Test" },
  { key: "intel", label: "Intel" },
  { key: "crystal", label: "Forecast" }
];

export default function BottomTabs({ active, onChange }) {
  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.row}>
          {NAV_ITEMS.map((item) => {
            const isActive = item.key === active;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => onChange(item.key)}
                style={[styles.tab, isActive && styles.active]}
              >
                <Text style={[styles.label, isActive && styles.activeLabel]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "rgba(11, 16, 32, 0.96)",
    padding: 8,
    ...shadow
  },
  row: {
    flexDirection: "row",
    gap: 8
  },
  tab: {
    borderRadius: radii.round,
    paddingHorizontal: 13,
    paddingVertical: 10,
    minWidth: 72,
    alignItems: "center"
  },
  active: {
    backgroundColor: colors.blue
  },
  label: {
    color: colors.muted,
    fontWeight: "800",
    fontSize: 12
  },
  activeLabel: {
    color: colors.white
  }
});
