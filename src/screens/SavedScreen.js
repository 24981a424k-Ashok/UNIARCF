import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ArticleCard from "../components/ArticleCard";
import Header from "../components/Header";
import { EmptyState, LoadingState } from "../components/LoadingState";
import Screen from "../components/Screen";
import { deleteSavedArticle, getSavedArticles } from "../api";
import { asArray, normalizeArticle, requireUid } from "../utils";
import { colors, radii } from "../theme";

export default function SavedScreen({ session }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    const uid = requireUid(session);
    if (!uid) {
      setItems([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const payload = await getSavedArticles(uid);
      setItems(asArray(payload.articles || payload.items));
    } catch (error) {
      Alert.alert("Saved sync failed", error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, [session?.uid]);

  async function remove(article) {
    const uid = requireUid(session);
    if (!uid) return;
    try {
      await deleteSavedArticle(uid, article.id);
      setItems((prev) =>
        prev.filter((item) => normalizeArticle(item).id !== article.id)
      );
    } catch (error) {
      Alert.alert("Remove failed", error.message);
    }
  }

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load();
      }}
    >
      <Header
        title="Saved Intelligence"
        subtitle="Reports you bookmarked for later"
        session={session}
      />
      {loading ? (
        <LoadingState />
      ) : items.length ? (
        items.map((item) => (
          <View key={normalizeArticle(item).id} style={styles.item}>
            <ArticleCard item={item} category="world" />
            <TouchableOpacity
              style={styles.remove}
              onPress={() => remove(normalizeArticle(item))}
            >
              <Text style={styles.removeText}>Remove from saved</Text>
            </TouchableOpacity>
          </View>
        ))
      ) : (
        <EmptyState
          title="No saved articles"
          message="Save stories from the home feed to build this list."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: {
    gap: 8
  },
  remove: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: "center"
  },
  removeText: {
    color: colors.red,
    fontWeight: "900"
  }
});
