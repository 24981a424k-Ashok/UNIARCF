import { Alert, Linking, Share } from "react-native";
import { FALLBACK_IMAGES } from "./config";

export function asArray(value) {
  return Array.isArray(value) ? value : [];
}

export function pickTitle(item = {}) {
  return (
    item.title ||
    item.news_headline ||
    item.headline ||
    item.name ||
    "Untitled intelligence"
  );
}

export function pickSummary(item = {}) {
  if (Array.isArray(item.intelligence_summary)) {
    return item.intelligence_summary.join("\n");
  }
  return (
    item.summary ||
    item.description ||
    item.why ||
    item.newspaper_summary ||
    item.excerpt ||
    "No summary available yet."
  );
}

export function pickImage(item = {}, category = "breaking") {
  const key = String(category || "").toLowerCase();
  const fallback =
    Object.keys(FALLBACK_IMAGES).find((name) => key.includes(name)) ||
    "breaking";
  return item.image_url || item.image || item.urlToImage || FALLBACK_IMAGES[fallback];
}

export function pickSource(item = {}) {
  return item.source_name || item.source || item.publisher || "Intelligence Node";
}

export function pickUrl(item = {}) {
  return item.url || item.link || item.target_url || "";
}

export function pickId(item = {}) {
  return String(item.id || item.article_id || item.url || pickTitle(item));
}

export function formatDate(value) {
  if (!value) return "Recent";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function normalizeArticle(item = {}, category = "breaking") {
  return {
    raw: item,
    id: pickId(item),
    title: pickTitle(item),
    summary: pickSummary(item),
    image: pickImage(item, category),
    source: pickSource(item),
    url: pickUrl(item),
    tags: asArray(item.tags),
    publishedAt: item.published_at || item.created_at || item.date,
    category,
    impactScore: item.impact_score,
    biasRating: item.bias_rating,
    urgency: item.urgency,
    matchedInterest: item.matched_interest,
    affected: item.affected || item.who_is_affected,
    why: item.why || item.why_it_matters,
    bullets: asArray(item.bullets || item.summary_bullets || item.intelligence_summary)
  };
}

export async function openExternalUrl(url) {
  if (!url || !String(url).startsWith("http")) {
    Alert.alert("Unavailable", "This item does not include an external link.");
    return;
  }
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  }
}

export async function shareArticle(article) {
  const title = pickTitle(article.raw || article);
  const url = pickUrl(article.raw || article);
  await Share.share({
    message: url ? `${title}\n${url}` : title
  });
}

export function requireUid(session) {
  if (!session?.uid) {
    Alert.alert("Sign in required", "Please sign in to use this action.");
    return null;
  }
  return session.uid;
}
