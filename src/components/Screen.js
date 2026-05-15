import React from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View
} from "react-native";
import { colors } from "../theme";

export default function Screen({
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
  contentStyle
}) {
  const body = (
    <View style={[styles.content, contentStyle]}>{children}</View>
  );

  return (
    <View style={styles.wrap}>
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.blue}
              />
            ) : undefined
          }
        >
          {body}
        </ScrollView>
      ) : (
        body
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: colors.bg
  },
  content: {
    padding: 16,
    paddingBottom: 110,
    gap: 16
  }
});
