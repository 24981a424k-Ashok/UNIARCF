import React from "react";
import {
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import * as Speech from "expo-speech";
import { colors, radii, shadow } from "../theme";
import { asArray, formatDate, normalizeArticle, openExternalUrl, shareArticle } from "../utils";

function SmallButton({ label, onPress, tone = "default" }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.smallButton, tone === "blue" && styles.smallBlue]}
    >
      <Text style={[styles.smallButtonText, tone === "blue" && styles.smallBlueText]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function ArticleCard({
  item,
  category,
  compact = false,
  onSave,
  onTrack,
  onUpdate,
  onChat
}) {
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const article = normalizeArticle(item, category);

  async function handleListen() {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }

    const textToSpeak = [
      article.title,
      ...article.bullets,
      article.affected ? `Who is affected: ${article.affected}` : "",
      article.why ? `Why it matters: ${article.why}` : ""
    ]
      .filter(Boolean)
      .join(". ");

    setIsSpeaking(true);
    Speech.speak(textToSpeak, {
      onDone: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false)
    });
  }

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => openExternalUrl(article.url)}
      style={[styles.card, compact && styles.compactCard]}
    >
      <ImageBackground
        source={{ uri: article.image }}
        style={[styles.image, compact && styles.compactImage]}
        imageStyle={styles.imageStyle}
      >
        <View style={styles.imageOverlay}>
          <Text style={styles.source} numberOfLines={1}>
            {article.source}
          </Text>
          {article.impactScore !== undefined && (
            <Text style={styles.score}>Impact {article.impactScore}/10</Text>
          )}
        </View>
      </ImageBackground>
      <View style={styles.body}>
        <Text style={[styles.title, compact && styles.compactTitle]} numberOfLines={compact ? 2 : 3}>
          {article.title}
        </Text>
        {!compact && (
          <Text style={styles.summary}>
            {article.summary}
          </Text>
        )}

        {!compact && article.bullets && article.bullets.length > 0 && (
          <View style={styles.bullets}>
            {article.bullets.map((bullet, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <Text style={styles.bulletDot}>•</Text>
                <Text style={styles.bulletText}>{bullet}</Text>
              </View>
            ))}
          </View>
        )}

        {!compact && article.affected && (
          <View style={styles.affectedBox}>
            <Text style={styles.affectedTitle}>Who is affected</Text>
            <Text style={styles.affectedText}>{article.affected}</Text>
          </View>
        )}

        {!compact && article.why && (
          <View style={styles.whyBox}>
            <Text style={styles.whyTitle}>Why it matters</Text>
            <Text style={styles.whyText}>{article.why}</Text>
          </View>
        )}
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{formatDate(article.publishedAt)}</Text>
          {!!article.urgency && <Text style={styles.urgent}>{article.urgency}</Text>}
        </View>
        {!compact && article.tags.length > 0 && (
          <View style={styles.tags}>
            {article.tags.slice(0, 3).map((tag) => (
              <Text key={tag} style={styles.tag}>
                {tag}
              </Text>
            ))}
          </View>
        )}
        <View style={styles.actions}>
          <SmallButton label="Share" onPress={() => shareArticle(article)} />
          <SmallButton
            label={isSpeaking ? "Stop ⏹" : "Listen 🔊"}
            tone={isSpeaking ? "blue" : "default"}
            onPress={handleListen}
          />
          {onSave && <SmallButton label="Save" onPress={() => onSave(article)} />}
          {onTrack && <SmallButton label="Track" onPress={() => onTrack(article)} />}
          {onUpdate && <SmallButton label="Update" onPress={() => onUpdate(article)} />}
          {onChat && <SmallButton label="Chat" tone="blue" onPress={() => onChat(article)} />}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    overflow: "hidden",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow
  },
  compactCard: {
    width: 280,
    marginRight: 12
  },
  image: {
    height: 190,
    justifyContent: "flex-end"
  },
  compactImage: {
    height: 140
  },
  imageStyle: {
    backgroundColor: colors.cardAlt
  },
  imageOverlay: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    padding: 12,
    backgroundColor: "rgba(2, 6, 23, 0.66)"
  },
  source: {
    flex: 1,
    color: colors.text,
    fontWeight: "900",
    fontSize: 12
  },
  score: {
    color: colors.gold,
    fontWeight: "900",
    fontSize: 11
  },
  body: {
    padding: 14,
    gap: 10
  },
  title: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900"
  },
  compactTitle: {
    fontSize: 15,
    lineHeight: 20
  },
  summary: {
    color: colors.muted,
    lineHeight: 20
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10
  },
  meta: {
    color: colors.faint,
    fontSize: 12,
    fontWeight: "700"
  },
  urgent: {
    color: colors.red,
    fontSize: 12,
    fontWeight: "900"
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  tag: {
    color: colors.cyan,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.24)",
    borderRadius: radii.round,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: "800"
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  smallButton: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 7
  },
  smallBlue: {
    borderColor: colors.blue,
    backgroundColor: colors.blue
  },
  smallButtonText: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 12
  },
  smallBlueText: {
    color: colors.white
  },
  bullets: {
    gap: 8,
    marginVertical: 4
  },
  bulletRow: {
    flexDirection: "row",
    gap: 8
  },
  bulletDot: {
    color: colors.blue,
    fontWeight: "900"
  },
  bulletText: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    lineHeight: 20
  },
  affectedBox: {
    backgroundColor: "rgba(59, 130, 246, 0.08)",
    borderLeftWidth: 3,
    borderLeftColor: colors.blue,
    padding: 12,
    borderRadius: radii.sm,
    gap: 4
  },
  affectedTitle: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  affectedText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20
  },
  whyBox: {
    backgroundColor: "rgba(245, 158, 11, 0.08)",
    borderLeftWidth: 3,
    borderLeftColor: colors.gold,
    padding: 12,
    borderRadius: radii.sm,
    gap: 4
  },
  whyTitle: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  whyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20
  }
});
