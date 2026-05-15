import { API_BASE_URL } from "./config";

const DEFAULT_TIMEOUT_MS = 45000;

function trimSlashes(value) {
  return String(value || "").replace(/^\/+|\/+$/g, "");
}

export function buildUrl(path, query = {}) {
  const cleanPath = trimSlashes(path);
  const url = new URL(`${API_BASE_URL.replace(/\/+$/g, "")}/${cleanPath}`);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });
  return url.toString();
}

export async function apiFetch(path, options = {}) {
  const {
    query,
    method = "GET",
    body,
    headers,
    timeoutMs = DEFAULT_TIMEOUT_MS
  } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  try {
    const response = await fetch(buildUrl(path, query), {
      method,
      headers: {
        ...(body && !isFormData ? { "Content-Type": "application/json" } : {}),
        ...(headers || {})
      },
      body: body && !isFormData ? JSON.stringify(body) : body,
      signal: controller.signal
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok || (payload && typeof payload === "object" && payload.status === "error")) {
      const message =
        typeof payload === "string"
          ? payload
          : payload?.message || payload?.error || response.statusText;
      throw new Error(message || "Request failed");
    }

    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

export function getBootstrap(params = {}) {
  return apiFetch("/api/v2/bootstrap", { query: params });
}

export function getMoreStories(category, offset, lang) {
  return apiFetch(`/api/more-stories/${encodeURIComponent(category)}/${offset}`, {
    query: { lang }
  });
}

export function getBreakingNews(country) {
  return apiFetch("/api/breaking-news", { query: { country } });
}

export function getStudentNews(params = {}) {
  return apiFetch("/api/v2/get-student-news", { query: params });
}

export function getStudentTrends(country) {
  return apiFetch("/api/v2/get-student-trends", { query: { country } });
}

export function getPersonalNews(params = {}) {
  return apiFetch("/api/v2/get-personal-news", { query: params });
}

export function chatWithArticle(articleId, query) {
  return apiFetch("/api/v2/chat", {
    method: "POST",
    body: { article_id: articleId, query }
  });
}

export function updateArticle(articleId, body = {}) {
  return apiFetch(`/api/v2/articles/${articleId}/update`, {
    method: "POST",
    body
  });
}

export function legacyUpdateArticle(articleId) {
  return apiFetch(`/api/articles/${articleId}/update`, { method: "POST" });
}

export function getUniverseNews(country) {
  return apiFetch("/api/v2/universe/news", {
    method: "POST",
    body: { country }
  });
}

export function translateStories(stories, lang) {
  return apiFetch("/api/v2/translate-node", {
    method: "POST",
    body: { stories, lang }
  });
}

export function getGeoPrediction() {
  return apiFetch("/api/v2/geopolitics-prediction");
}

export function generateExam() {
  return apiFetch("/api/v2/generate-exam", { method: "POST" });
}

export function loginWithToken(idToken) {
  return apiFetch("/api/login", {
    method: "POST",
    body: { id_token: idToken }
  });
}

export function sendOtp(phone) {
  return apiFetch("/api/auth/twilio/send-otp", {
    method: "POST",
    body: { phone }
  });
}

export function verifyOtp(phone, otp) {
  return apiFetch("/api/auth/twilio/verify-otp", {
    method: "POST",
    body: { phone, otp }
  });
}

export function saveArticle(firebaseUid, articleId, title) {
  return apiFetch("/api/retention/save", {
    method: "POST",
    body: {
      firebase_uid: firebaseUid,
      article_id: String(articleId),
      title
    }
  });
}

export function trackTopic(firebaseUid, articleId, language = "english") {
  return apiFetch("/api/retention/track_topic", {
    method: "POST",
    body: {
      firebase_uid: firebaseUid,
      article_id: String(articleId),
      language
    }
  });
}

export function getSavedArticles(uid) {
  return apiFetch("/api/retention/saved-articles", { query: { uid } });
}

export function deleteSavedArticle(uid, articleId) {
  return apiFetch(`/api/retention/saved/${uid}`, {
    method: "DELETE",
    body: { article_id: String(articleId) }
  });
}

export function getReadHistory(uid) {
  return apiFetch("/api/user/read-history", { query: { uid } });
}

export function recordReadHistory(firebaseUid, articleId, title) {
  return apiFetch("/api/retention/history", {
    method: "POST",
    body: {
      firebase_uid: firebaseUid,
      article_id: String(articleId),
      title
    }
  });
}

export function pingStreak(firebaseUid) {
  return apiFetch("/api/retention/ping_streak", {
    method: "POST",
    body: { firebase_uid: firebaseUid }
  });
}
