import React, { useEffect, useState } from "react";
import { Alert } from "react-native";
import ArticleCard from "../components/ArticleCard";
import Header from "../components/Header";
import { EmptyState, LoadingState } from "../components/LoadingState";
import Screen from "../components/Screen";
import { getReadHistory } from "../api";
import { asArray, normalizeArticle, requireUid } from "../utils";

export default function HistoryScreen({ session }) {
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
      const payload = await getReadHistory(uid);
      setItems(asArray(payload.history || payload.articles || payload.items));
    } catch (error) {
      Alert.alert("History sync failed", error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, [session?.uid]);

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load();
      }}
    >
      <Header
        title="Reading History"
        subtitle="Stories opened from this native app"
        session={session}
      />
      {loading ? (
        <LoadingState />
      ) : items.length ? (
        items.map((item) => (
          <ArticleCard
            key={normalizeArticle(item).id}
            item={item}
            category="world"
          />
        ))
      ) : (
        <EmptyState
          title="No history yet"
          message="Open stories from the dashboard and they will appear here."
        />
      )}
    </Screen>
  );
}
