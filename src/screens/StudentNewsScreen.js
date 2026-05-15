import React, { useEffect, useState } from "react";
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
import { getStudentNews, getStudentTrends, trackTopic } from "../api";
import {
  COUNTRIES,
  DEFAULT_LANG,
  LANGUAGES,
  STUDENT_CATEGORIES,
  STUDENT_PORTALS,
  STUDENT_PROFILES
} from "../config";
import { asArray, normalizeArticle, openExternalUrl, requireUid } from "../utils";
import { colors, radii } from "../theme";

const LIMIT = 20;

export default function StudentNewsScreen({ session }) {
  const [category, setCategory] = useState("All Updates");
  const [country, setCountry] = useState("India");
  const [profile, setProfile] = useState("General");
  const [lang, setLang] = useState(DEFAULT_LANG);
  const [articles, setArticles] = useState([]);
  const [trends, setTrends] = useState({});
  const [offset, setOffset] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingFilter, setLoadingFilter] = useState(null);
  const {
    loading,
    refreshing,
    label: loadingLabel,
    run
  } = useRequestHandler({
    initialLoading: true,
    initialLabel: "Loading student updates..."
  });

  async function load(next = {}, options = {}) {
    const append = !!options.append;
    const params = {
      country: next.country ?? country,
      category: next.category ?? category,
      profile: next.profile ?? profile,
      lang: next.lang ?? lang,
      offset: append ? offset : 0,
      limit: LIMIT
    };

    if (append) {
      if (loading || loadingMore) return;
      setLoadingMore(true);
      try {
        const [news, trendPayload] = await Promise.all([
          getStudentNews(params),
          getStudentTrends(params.country)
        ]);
        const incoming = asArray(news.articles);
        setArticles((prev) => [...prev, ...incoming]);
        setOffset(offset + incoming.length);
        setTrends(trendPayload.trends || {});
      } catch (error) {
        Alert.alert("Student news failed", error.message);
      } finally {
        setLoadingMore(false);
      }
      return;
    }

    const result = await run({
      label:
        options.label ||
        `Loading ${params.category} for ${params.profile} students in ${params.country}...`,
      refreshing: options.refreshing,
      request: () =>
        Promise.all([getStudentNews(params), getStudentTrends(params.country)]),
      onSuccess: ([news, trendPayload]) => {
        const incoming = asArray(news.articles);
        setArticles(incoming);
        setOffset(incoming.length);
        setTrends(trendPayload.trends || {});
      },
      onError: (error) => {
        Alert.alert("Student news failed", error.message);
      }
    });
    if (!result?.stale) setLoadingFilter(null);
  }

  useEffect(() => {
    load({}, { label: "Loading student updates..." });
  }, []);

  function updateFilter(key, value) {
    const current = { category, country, profile, lang };
    if (current[key] === value) return;
    const next = { category, country, profile, lang, [key]: value };
    setCategory(next.category);
    setCountry(next.country);
    setProfile(next.profile);
    setLang(next.lang);
    setOffset(0);
    setLoadingFilter(value);
    load(next);
  }

  async function handleTrack(article) {
    const uid = requireUid(session);
    if (!uid) return;
    try {
      await trackTopic(uid, article.id, lang);
      Alert.alert("Tracking enabled", "Student update tracking is active.");
    } catch (error) {
      Alert.alert("Tracking failed", error.message);
    }
  }

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setOffset(0);
        load({}, {
          label: `Refreshing ${category} for ${country}...`,
          refreshing: true
        });
      }}
    >
      <Header
        title="Student Intelligence"
        subtitle="Scholarships, exams, admissions, internships, and career updates"
        session={session}
      />

      <View style={styles.filters}>
        <FilterChips
          items={STUDENT_CATEGORIES}
          value={category}
          onChange={(value) => updateFilter("category", value)}
          disabled={loading}
          loadingValue={loadingFilter}
        />
        <FilterChips
          items={COUNTRIES.filter((item) => item !== "Global")}
          value={country}
          onChange={(value) => updateFilter("country", value)}
          compact
          disabled={loading}
          loadingValue={loadingFilter}
        />
        <FilterChips
          items={STUDENT_PROFILES}
          value={profile}
          onChange={(value) => updateFilter("profile", value)}
          compact
          disabled={loading}
          loadingValue={loadingFilter}
        />
        <FilterChips
          items={LANGUAGES}
          value={lang}
          onChange={(value) => updateFilter("lang", value)}
          compact
          disabled={loading}
          loadingValue={loadingFilter}
        />
      </View>

      {loading ? (
        <LoadingState label={loadingLabel || "Loading student updates..."} />
      ) : (
        <>
          <View style={styles.metrics}>
            <Metric label="Articles" value={trends.total_articles || articles.length} />
            <Metric label="Urgent" value={trends.urgent || trends.high_priority || 0} />
            <Metric label="Region" value={country} />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Trusted Portals</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {STUDENT_PORTALS.map((portal) => (
                <TouchableOpacity
                  key={portal.url}
                  style={styles.portal}
                  onPress={() => openExternalUrl(portal.url)}
                >
                  <Text style={styles.portalTitle}>{portal.title}</Text>
                  <Text style={styles.portalText}>{portal.subtitle}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Latest Updates</Text>
            {articles.length ? (
              articles.map((item) => (
                <ArticleCard
                  key={normalizeArticle(item, "education").id}
                  item={item}
                  category="education"
                  onTrack={handleTrack}
                />
              ))
            ) : (
              <EmptyState
                title="No student updates found"
                message={`No ${category} updates were returned for ${profile} in ${country}.`}
              />
            )}
            <TouchableOpacity
              disabled={loadingMore}
              style={[styles.moreButton, loadingMore && styles.disabledButton]}
              onPress={() => load({}, { append: true })}
            >
              <Text style={styles.moreText}>
                {loadingMore ? "Loading more articles..." : "Load more articles"}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </Screen>
  );
}

function Metric({ label, value }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{String(value)}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  filters: {
    gap: 10
  },
  metrics: {
    flexDirection: "row",
    gap: 10
  },
  metric: {
    flex: 1,
    minHeight: 82,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: radii.md,
    padding: 12,
    justifyContent: "center"
  },
  metricValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  metricLabel: {
    color: colors.muted,
    marginTop: 5,
    fontWeight: "700"
  },
  section: {
    gap: 12
  },
  sectionTitle: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 20
  },
  portal: {
    width: 210,
    minHeight: 110,
    marginRight: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: 14,
    justifyContent: "space-between"
  },
  portalTitle: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 16
  },
  portalText: {
    color: colors.muted,
    lineHeight: 19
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
  }
});
