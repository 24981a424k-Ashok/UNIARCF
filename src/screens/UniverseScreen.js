import React, { useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import ArticleCard from "../components/ArticleCard";
import FilterChips from "../components/FilterChips";
import Header from "../components/Header";
import { EmptyState, LoadingState } from "../components/LoadingState";
import Screen from "../components/Screen";
import useRequestHandler from "../hooks/useRequestHandler";
import { getUniverseNews, translateStories } from "../api";
import { DEFAULT_LANG, LANGUAGES } from "../config";
import { asArray, normalizeArticle, openExternalUrl } from "../utils";
import { colors, radii } from "../theme";

export default function UniverseScreen({ session }) {
  const [country, setCountry] = useState("India");
  const [lang, setLang] = useState(DEFAULT_LANG);
  const [news, setNews] = useState(null);
  const [loadingFilter, setLoadingFilter] = useState(null);
  const {
    loading,
    label: loadingLabel,
    run
  } = useRequestHandler({
    initialLabel: "Establishing news links..."
  });

  async function search(next = {}) {
    const nextCountry = next.country ?? country;
    const nextLang = next.lang ?? lang;

    if (!nextCountry.trim()) {
      Alert.alert("Country required", "Enter a country or region.");
      return;
    }

    const result = await run({
      label: `Loading ${nextCountry.trim()} intelligence in ${nextLang}...`,
      request: async () => {
        const payload = await getUniverseNews(nextCountry.trim());
        let nextNews = payload.news || payload;
        if (nextLang !== DEFAULT_LANG) {
          const stories = [
            ...asArray(nextNews.top_stories),
            ...asArray(nextNews.breaking_news)
          ];
          if (stories.length) {
            const translated = await translateStories(stories, nextLang);
            if (translated.status === "success") {
              const topLength = asArray(nextNews.top_stories).length;
              nextNews = {
                ...nextNews,
                top_stories: translated.translated_stories.slice(0, topLength),
                breaking_news: translated.translated_stories.slice(topLength)
              };
            }
          }
        }
        return nextNews;
      },
      onSuccess: (nextNews) => {
        setNews(nextNews);
      },
      onError: (error) => {
        Alert.alert("Universe search failed", error.message);
      }
    });
    if (!result?.stale) setLoadingFilter(null);
  }

  function changeLang(value) {
    if (value === lang) return;
    setLang(value);
    if (news) {
      setLoadingFilter(value);
      search({ lang: value });
    }
  }

  const breaking = asArray(news?.breaking_news);
  const topStories = asArray(news?.top_stories);
  const papers = asArray(news?.newspapers || news?.papers);

  return (
    <Screen>
      <Header
        title="Universe"
        subtitle="Country-level intelligence, newspapers, and geopolitical impact"
        session={session}
      />

      <View style={styles.searchBox}>
        <TextInput
          value={country}
          onChangeText={setCountry}
          placeholder="India, Brazil, Singapore..."
          placeholderTextColor={colors.faint}
          style={styles.input}
        />
        <FilterChips
          items={LANGUAGES}
          value={lang}
          onChange={changeLang}
          compact
          disabled={loading}
          loadingValue={loadingFilter}
        />
        <TouchableOpacity
          disabled={loading}
          style={[styles.primary, loading && styles.disabledButton]}
          onPress={() => search()}
        >
          <Text style={styles.primaryText}>
            {loading ? "Loading country feed..." : "Search node"}
          </Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <LoadingState label={loadingLabel || "Establishing news links..."} />
      )}

      {!loading && !news && (
        <EmptyState
          title="Choose a country"
          message="The universe node will return breaking news, top stories, and newspaper context."
        />
      )}

      {!loading && !!news?.newspaper_summary && (
        <View style={styles.summaryBox}>
          <Text style={styles.sectionTitle}>Daily Newspaper Briefing</Text>
          <Text style={styles.summary}>{news.newspaper_summary}</Text>
        </View>
      )}

      {!loading && breaking.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Breaking in {country}</Text>
          {breaking.map((item) => (
            <ArticleCard
              key={normalizeArticle(item, "breaking").id}
              item={item}
              category="breaking"
              compact={false}
            />
          ))}
        </View>
      )}

      {!loading && topStories.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Strategic Signals</Text>
          {topStories.map((item) => (
            <ArticleCard
              key={normalizeArticle(item, "world").id}
              item={item}
              category="world"
            />
          ))}
        </View>
      )}

      {!loading && papers.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Newspaper Shelf</Text>
          {papers.map((paper) => (
            <TouchableOpacity
              key={paper.url || paper.name}
              style={styles.paper}
              onPress={() => openExternalUrl(paper.url)}
            >
              <Text style={styles.paperTitle}>{paper.name || paper.title}</Text>
              <Text style={styles.paperMeta}>{paper.country || country}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: radii.md,
    padding: 14
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    color: colors.text,
    paddingHorizontal: 14
  },
  primary: {
    minHeight: 50,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blue
  },
  disabledButton: {
    opacity: 0.65
  },
  primaryText: {
    color: colors.white,
    fontWeight: "900"
  },
  section: {
    gap: 12
  },
  sectionTitle: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 20
  },
  summaryBox: {
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: 14
  },
  summary: {
    color: colors.text,
    lineHeight: 22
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
    fontWeight: "900"
  },
  paperMeta: {
    color: colors.muted,
    marginTop: 4
  }
});
