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
import {
  chatWithArticle,
  getPersonalNews,
  trackTopic,
  updateArticle
} from "../api";
import { DEFAULT_INTERESTS, DEFAULT_LANG, LANGUAGES } from "../config";
import { asArray, normalizeArticle, requireUid } from "../utils";
import { colors, radii } from "../theme";

export default function PersonalAgentScreen({ session }) {
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState(DEFAULT_LANG);
  const [selected, setSelected] = useState(["Artificial Intelligence", "Cybersecurity"]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [chatArticle, setChatArticle] = useState(null);
  const [chatQuery, setChatQuery] = useState("");
  const [chatResponse, setChatResponse] = useState("");

  function toggleInterest(interest) {
    setSelected((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  }

  async function search() {
    if (!query.trim() && selected.length === 0) {
      Alert.alert("Add focus", "Enter a query or choose at least one interest.");
      return;
    }
    setLoading(true);
    setChatResponse("");
    try {
      const payload = await getPersonalNews({
        q: query.trim(),
        interests: selected.join(","),
        lang
      });
      setArticles(asArray(payload.articles));
    } catch (error) {
      Alert.alert("Personal agent failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleChat(article) {
    setChatArticle(article);
    setChatQuery(`Explain why this matters: ${article.title}`);
  }

  async function sendChat() {
    if (!chatArticle || !chatQuery.trim()) return;
    setLoading(true);
    try {
      const payload = await chatWithArticle(chatArticle.id, chatQuery.trim());
      setChatResponse(payload.response || payload.answer || "No response returned.");
    } catch (error) {
      Alert.alert("AI chat failed", error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleTrack(article) {
    const uid = requireUid(session);
    if (!uid) return;
    try {
      await trackTopic(uid, article.id, lang);
      Alert.alert("Tracking enabled", "Your agent will monitor this topic.");
    } catch (error) {
      Alert.alert("Tracking failed", error.message);
    }
  }

  async function handleBounty(article) {
    try {
      await updateArticle(article.id, {
        news_id: Number(article.id),
        reason: "Personal Agent Report"
      });
      Alert.alert("Submitted", "The report was sent for verification.");
    } catch (error) {
      Alert.alert("Submission failed", error.message);
    }
  }

  return (
    <Screen>
      <Header
        title="Personal AI Agent"
        subtitle="Ask for a custom feed and chat with individual reports"
        session={session}
      />

      <View style={styles.searchBox}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="AI policy in India, chip stocks, climate tech..."
          placeholderTextColor={colors.faint}
          style={styles.input}
        />
        <FilterChips items={LANGUAGES} value={lang} onChange={setLang} compact />
        <View style={styles.interests}>
          {DEFAULT_INTERESTS.map((interest) => {
            const active = selected.includes(interest);
            return (
              <TouchableOpacity
                key={interest}
                style={[styles.interest, active && styles.interestActive]}
                onPress={() => toggleInterest(interest)}
              >
                <Text style={[styles.interestText, active && styles.interestTextActive]}>
                  {interest}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity style={styles.primary} onPress={search}>
          <Text style={styles.primaryText}>Generate personal feed</Text>
        </TouchableOpacity>
      </View>

      {chatArticle && (
        <View style={styles.chatBox}>
          <Text style={styles.chatTitle}>Chat with: {chatArticle.title}</Text>
          <TextInput
            value={chatQuery}
            onChangeText={setChatQuery}
            multiline
            placeholder="Ask a follow-up"
            placeholderTextColor={colors.faint}
            style={[styles.input, styles.chatInput]}
          />
          <TouchableOpacity style={styles.primary} onPress={sendChat}>
            <Text style={styles.primaryText}>Ask AI</Text>
          </TouchableOpacity>
          {!!chatResponse && <Text style={styles.answer}>{chatResponse}</Text>}
        </View>
      )}

      {loading ? (
        <LoadingState label="Agent is searching..." />
      ) : articles.length ? (
        articles.map((item) => (
          <ArticleCard
            key={normalizeArticle(item, "technology").id}
            item={item}
            category="technology"
            onTrack={handleTrack}
            onUpdate={handleBounty}
            onChat={handleChat}
          />
        ))
      ) : (
        <EmptyState
          title="Your agent is ready"
          message="Pick interests and generate a custom news feed."
        />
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
  interests: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  interest: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.round,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  interestActive: {
    borderColor: colors.purple,
    backgroundColor: "rgba(168, 85, 247, 0.16)"
  },
  interestText: {
    color: colors.muted,
    fontWeight: "800",
    fontSize: 12
  },
  interestTextActive: {
    color: colors.text
  },
  primary: {
    backgroundColor: colors.blue,
    minHeight: 50,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center"
  },
  primaryText: {
    color: colors.white,
    fontWeight: "900"
  },
  chatBox: {
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: 14
  },
  chatTitle: {
    color: colors.text,
    fontWeight: "900"
  },
  chatInput: {
    minHeight: 100,
    paddingTop: 12,
    textAlignVertical: "top"
  },
  answer: {
    color: colors.text,
    lineHeight: 21
  }
});
