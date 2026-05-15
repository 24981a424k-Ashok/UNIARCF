import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { colors, radii } from "../theme";

export default function FilterChips({
  items,
  value,
  onChange,
  compact = false,
  disabled = false,
  loadingValue
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.row}>
        {(items || []).map((item) => {
          const label = typeof item === "string" ? item : item.label;
          const itemValue = typeof item === "string" ? item : item.value;
          const active = itemValue === value;
          const isLoading = loadingValue === itemValue;
          return (
            <TouchableOpacity
              key={itemValue}
              disabled={disabled || active}
              onPress={() => onChange(itemValue)}
              style={[
                styles.chip,
                compact && styles.compact,
                active && styles.active,
                disabled && !active && styles.disabled
              ]}
            >
              {isLoading && <ActivityIndicator color={colors.blue} size="small" />}
              <Text style={[styles.label, active && styles.activeLabel]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 8
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.round,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: colors.panel
  },
  compact: {
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  active: {
    borderColor: colors.blue,
    backgroundColor: "rgba(59, 130, 246, 0.16)"
  },
  disabled: {
    opacity: 0.55
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "700"
  },
  activeLabel: {
    color: colors.text
  }
});
