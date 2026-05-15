import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import ArticleCard from "../components/ArticleCard";
import FilterChips from "../components/FilterChips";
import Header from "../components/Header";
import { EmptyState, LoadingState } from "../components/LoadingState";
import Screen from "../components/Screen";
import useRequestHandler from "../hooks/useRequestHandler";
import {
  getBootstrap,
  getMoreStories,
  legacyUpdateArticle,
  recordReadHistory,
  saveArticle,
  trackTopic,
  translateStories
} from "../api";
import {
  COUNTRIES,
  DEFAULT_CATEGORIES,
  DEFAULT_LANG,
  LANGUAGES
} from "../config";
import { asArray, normalizeArticle, openExternalUrl, requireUid } from "../utils";
import { colors, radii } from "../theme";

export default function DashboardScreen({ session, navigate, onSignOut }) {
  const [category, setCategory] = useState("top_stories");
  const [country, setCountry] = useState("Global");
  const [lang, setLang] = useState(DEFAULT_LANG);
  const [data, setData] = useState(null);
  const [extraStories, setExtraStories] = useState([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingFilter, setLoadingFilter] = useState(null);
  const {
    loading,
    refreshing,
    label: loadingLabel,
    run
  } = useRequestHandler({
    initialLoading: true,
    initialLabel: "Synchronizing global news..."
  });

  const categories = useMemo(() => {
    const remote = asArray(data?.categories);
    return remote.length ? ["top_stories", ...remote] : DEFAULT_CATEGORIES;
  }, [data]);

  async function load(next = {}, options = {}) {
    const nextCategory = next.category ?? category;
    const nextCountry = next.country ?? country;
    const nextLang = next.lang ?? lang;
    const label =
      options.label ||
      `Loading ${formatCategory(nextCategory)} for ${nextCountry} in ${nextLang}...`;

    const result = await run({
      label,
      refreshing: options.refreshing,
      request: async () => {
        // Rely on backend translation by passing the lang parameter
        const payload = await getBootstrap({
          lang: nextLang,
          category: nextCategory === "top_stories" ? undefined : nextCategory,
          country: nextCountry === "Global" ? undefined : nextCountry
        });

        // Fallback: If server didn't translate, or to ensure AI modules are translated
        if (nextLang && nextLang.toLowerCase() !== "english") {
          const digest = payload.digest || {};
          const translateSection = async (data) => {
            const arr = asArray(data);
            if (!arr.length) return arr;
            try {
              const res = await translateStories(arr, nextLang);
              return res.translated_stories || arr;
            } catch (e) {
              console.warn(`Translation failed for section: ${e.message}`);
              return arr;
            }
          };

          const [top, breaking, trending] = await Promise.all([
            translateSection(digest.top_stories),
            translateSection(digest.breaking_news),
            translateSection(digest.trending_news)
          ]);

          payload.digest = { ...digest, top_stories: top, breaking_news: breaking, trending_news: trending };
        }
        return payload;
      },
      onSuccess: (payload) => {
        setData(payload);
        setExtraStories([]);
      },
      onError: (error) => {
        Alert.alert("Dashboard sync failed", error.message);
      }
    });
    if (!result?.stale) setLoadingFilter(null);
  }

  useEffect(() => {
    load({}, { label: "Synchronizing global news..." });
  }, []);

  function changeCategory(value) {
    if (value === category) return;
    setCategory(value);
    setLoadingFilter(value);
    load({ category: value });
  }

  function changeCountry(value) {
    if (value === country) return;
    setCountry(value);
    setLoadingFilter(value);
    load({ country: value });
  }

  function changeLang(value) {
    if (value === lang) return;
    setLang(value);
    setLoadingFilter(value);
    load({ lang: value });
  }

  async function loadMore() {
    if (loading || loadingMore) return;
    setLoadingMore(true);
    try {
      const current = topStories.length + extraStories.length;
      const payload = await getMoreStories(category, current, lang);
      let stories = payload.stories || payload.articles || payload.news || [];

      // Translate additional stories if necessary
      if (lang && lang.toLowerCase() !== "english" && stories.length > 0) {
        try {
          const translatedResult = await translateStories(stories, lang);
          if (translatedResult.status === "success" && translatedResult.translated_stories) {
            stories = translatedResult.translated_stories;
          }
        } catch (e) {
          console.warn("Load more translation failed:", e);
        }
      }

      setExtraStories((prev) => [...prev, ...stories]);
    } catch (error) {
      Alert.alert("More stories failed", error.message);
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleSave(article) {
    const uid = requireUid(session);
    if (!uid) return;
    try {
      await saveArticle(uid, article.id, article.title);
      Alert.alert("Saved", "Article added to your saved intelligence.");
    } catch (error) {
      Alert.alert("Save failed", error.message);
    }
  }

  async function handleTrack(article) {
    const uid = requireUid(session);
    if (!uid) return;
    try {
      await trackTopic(uid, article.id, lang);
      Alert.alert("Tracking enabled", "You will receive updates for this topic.");
    } catch (error) {
      Alert.alert("Tracking failed", error.message);
    }
  }

  async function handleUpdate(article) {
    try {
      await legacyUpdateArticle(article.id);
      Alert.alert("Requested", "AI update request submitted.");
    } catch (error) {
      Alert.alert("Update failed", error.message);
    }
  }

  async function handleRead(item) {
    const article = normalizeArticle(item, category);
    if (session?.uid) {
      recordReadHistory(session.uid, article.id, article.title).catch(() => {});
    }
    openExternalUrl(article.url);
  }

  if (loading && !data) {
    return (
      <Screen>
        <LoadingState label="Synchronizing global news..." />
      </Screen>
    );
  }

  const digest = data?.digest || {};
  const topStories = asArray(digest.top_stories);
  const breaking = asArray(digest.breaking_news);
  const brief = asArray(digest.brief);
  const trending = asArray(digest.trending_news);
  const papers = asArray(data?.papers);
  const allStories = [...topStories, ...extraStories];

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        load({}, {
          label: `Refreshing ${formatCategory(category)} for ${country}...`,
          refreshing: true
        });
      }}
    >
      <Header
        title={data?.trending_title || "Global Intelligence"}
        subtitle={data?.date || "Daily AI news briefing"}
        session={session}
        rightLabel={session?.guest ? "Sign in" : "Sign out"}
        onRightPress={onSignOut}
      />

      <View style={styles.filters}>
        <FilterChips
          items={categories}
          value={category}
          onChange={changeCategory}
          disabled={loading}
          loadingValue={loadingFilter}
        />
        <FilterChips
          items={COUNTRIES}
          value={country}
          onChange={changeCountry}
          compact
          disabled={loading}
          loadingValue={loadingFilter}
        />
        <FilterChips
          items={LANGUAGES}
          value={lang}
          onChange={changeLang}
          compact
          disabled={loading}
          loadingValue={loadingFilter}
        />
      </View>

      {loading ? (
        <LoadingState label={loadingLabel || "Loading filtered intelligence..."} />
      ) : (
        <>
      {digest.is_empty_regional && (
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Regional sync is warming up</Text>
          <Text style={styles.noticeText}>
            {digest.system_status_msg || "The backend is collecting fresh reports for this node."}
          </Text>
        </View>
      )}

      {breaking.length > 0 && category === "top_stories" && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Breaking Intelligence</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {breaking.slice(0, 10).map((item) => (
              <TouchableOpacity key={normalizeArticle(item).id} onPress={() => handleRead(item)}>
                <ArticleCard item={item} category="breaking" compact />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          {category === "top_stories" ? "Top Stories" : category}
        </Text>
        {allStories.length ? (
          allStories.map((item) => (
            <ArticleCard
              key={normalizeArticle(item, category).id}
              item={item}
              category={category}
              onSave={handleSave}
              onTrack={handleTrack}
              onUpdate={handleUpdate}
              onChat={() => navigate("agent")}
            />
          ))
        ) : (
          <EmptyState
            title="No stories yet"
            message={`No ${formatCategory(category)} stories were returned for ${country} in ${lang}.`}
          />
        )}
        <TouchableOpacity
          disabled={loadingMore}
          style={[styles.moreButton, loadingMore && styles.disabledButton]}
          onPress={loadMore}
        >
          <Text style={styles.moreText}>
            {loadingMore ? "Loading more stories..." : "Load more"}
          </Text>
        </TouchableOpacity>
      </View>

      {brief.length > 0 && category === "top_stories" && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Daily Intel Briefing</Text>
          {brief.slice(0, 12).map((point, index) => (
            <View key={`${point}-${index}`} style={styles.briefItem}>
              <Text style={styles.briefIndex}>{index + 1}</Text>
              <Text style={styles.briefText}>{String(point)}</Text>
            </View>
          ))}
        </View>
      )}

      {trending.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trending Signals</Text>
          {trending.map((item) => (
            <ArticleCard
              key={normalizeArticle(item, "trending").id}
              item={item}
              category="trending"
              onSave={handleSave}
              onTrack={handleTrack}
            />
          ))}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Newspapers</Text>
        {papers.length ? (
          papers.map((paper) => (
            <TouchableOpacity
              key={`${paper.country}-${paper.name}-${paper.url}`}
              style={styles.paper}
              onPress={() => openExternalUrl(paper.url)}
            >
              <Text style={styles.paperTitle}>{paper.name || paper.title}</Text>
              <Text style={styles.paperMeta}>{paper.country || "Global"}</Text>
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState message="No newspaper shelf returned for this node." />
        )}
      </View>
        </>
      )}
    </Screen>
  );
}

function formatCategory(value) {
  return String(value || "top stories").replace(/_/g, " ");
}

const styles = StyleSheet.create({
  filters: {
    gap: 10
  },
  notice: {
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.35)",
    backgroundColor: "rgba(245, 158, 11, 0.08)",
    borderRadius: radii.md,
    padding: 14,
    gap: 4
  },
  noticeTitle: {
    color: colors.gold,
    fontWeight: "900"
  },
  noticeText: {
    color: colors.muted,
    lineHeight: 20
  },
  section: {
    gap: 12
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900"
  },
  moreButton: {
    borderWidth: 1,
    borderColor: colors.blue,
    borderRadius: radii.md,
    alignItems: "center",
    paddingVertical: 13
  },
  disabledButton: {
    opacity: 0.65
  },
  moreText: {
    color: colors.blue,
    fontWeight: "900"
  },
  briefItem: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: radii.md
  },
  briefIndex: {
    color: colors.blue,
    fontWeight: "900",
    width: 24
  },
  briefText: {
    flex: 1,
    color: colors.text,
    lineHeight: 20
  },
  paper: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: radii.md,
    padding: 14
  },
  paperTitle: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 16
  },
  paperMeta: {
    color: colors.muted,
    marginTop: 4
  }
});
