import React, { useMemo, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import Header from "../components/Header";
import { EmptyState, LoadingState } from "../components/LoadingState";
import Screen from "../components/Screen";
import { generateExam } from "../api";
import { colors, radii } from "../theme";
import { asArray } from "../utils";

export default function MockTestScreen({ session }) {
  const [exam, setExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function startExam() {
    setLoading(true);
    setSubmitted(false);
    setAnswers({});
    setIndex(0);
    try {
      const payload = await generateExam();
      console.log("Exam Payload Received:", JSON.stringify(payload).substring(0, 500));
      
      // Look for questions in every possible location
      let questions = asArray(payload.questions);
      if (questions.length === 0) questions = asArray(payload.exam?.questions);
      if (questions.length === 0) questions = asArray(payload.quiz);
      if (questions.length === 0) questions = asArray(payload.data?.questions);
      if (questions.length === 0 && Array.isArray(payload)) questions = payload;

      if (questions.length === 0) {
         throw new Error("The AI engine returned a success status but no questions were found in the data. This usually happens when the news cycle is refreshing.");
      }
      
      setExam({ questions });
    } catch (error) {
      console.error("Exam Load Error:", error);
      Alert.alert("Exam generation failed", error.message);
      setExam(null);
    } finally {
      setLoading(false);
    }
  }

  const questions = exam?.questions || [];
  const current = questions[index];

  const score = useMemo(() => {
    if (!submitted) return 0;
    return questions.reduce((total, question, qIndex) => {
      return total + (answers[qIndex] === question.correct_answer ? 1 : 0);
    }, 0);
  }, [submitted, answers, questions]);

  function selectOption(optionIndex) {
    setAnswers((prev) => ({
      ...prev,
      [index]: String.fromCharCode(65 + optionIndex)
    }));
  }

  return (
    <Screen>
      <Header
        title="Mock Test"
        subtitle="Generate and attempt an AI exam session"
        session={session}
      />

      {!exam && !loading && (
        <View style={styles.startBox}>
          <Text style={styles.startTitle}>Ready for a 10 minute drill</Text>
          <Text style={styles.startText}>
            The backend creates a fresh question set. Submit when you are done
            to see score and explanations.
          </Text>
          <TouchableOpacity style={styles.primary} onPress={startExam}>
            <Text style={styles.primaryText}>Start exam</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && <LoadingState label="Generating exam..." />}

      {exam && !submitted && current && (
        <View style={styles.examBox}>
          <View style={styles.progressRow}>
            <Text style={styles.progress}>
              Question {index + 1} of {questions.length}
            </Text>
            {!!current.section && <Text style={styles.section}>{current.section}</Text>}
          </View>
          <Text style={styles.question}>{current.question}</Text>
          {(current.options || []).map((option, optIndex) => {
            const letter = String.fromCharCode(65 + optIndex);
            const selected = answers[index] === letter;
            return (
              <TouchableOpacity
                key={`${letter}-${option}`}
                style={[styles.option, selected && styles.optionSelected]}
                onPress={() => selectOption(optIndex)}
              >
                <Text style={[styles.optionLetter, selected && styles.optionLetterSelected]}>
                  {letter}
                </Text>
                <Text style={styles.optionText}>{option}</Text>
              </TouchableOpacity>
            );
          })}
          <View style={styles.navRow}>
            <TouchableOpacity
              disabled={index === 0}
              style={[styles.navBtn, index === 0 && styles.disabled]}
              onPress={() => setIndex(index - 1)}
            >
              <Text style={styles.navText}>Previous</Text>
            </TouchableOpacity>
            {index < questions.length - 1 ? (
              <TouchableOpacity style={styles.navBtn} onPress={() => setIndex(index + 1)}>
                <Text style={styles.navText}>Next</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.submitBtn} onPress={() => setSubmitted(true)}>
                <Text style={styles.primaryText}>Submit</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {submitted && (
        <View style={styles.resultBox}>
          <Text style={styles.score}>{score}/{questions.length}</Text>
          <Text style={styles.resultTitle}>Final score</Text>
          {questions.map((question, qIndex) => {
            const userAnswer = answers[qIndex] || "Skipped";
            const correct = userAnswer === question.correct_answer;
            return (
              <View
                key={`${qIndex}-${question.question}`}
                style={[styles.analysis, correct ? styles.correct : styles.incorrect]}
              >
                <Text style={styles.analysisTitle}>
                  Q{qIndex + 1}. {question.question}
                </Text>
                <Text style={styles.analysisText}>
                  Your answer: {userAnswer} | Correct: {question.correct_answer}
                </Text>
                {!!question.explanation && (
                  <Text style={styles.explanation}>{question.explanation}</Text>
                )}
              </View>
            );
          })}
          <TouchableOpacity style={styles.primary} onPress={startExam}>
            <Text style={styles.primaryText}>Take another test</Text>
          </TouchableOpacity>
        </View>
      )}

      {exam && !current && !loading && (
        <EmptyState message="The exam returned without questions." />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  startBox: {
    gap: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: radii.md,
    padding: 16
  },
  startTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "900"
  },
  startText: {
    color: colors.muted,
    lineHeight: 21
  },
  primary: {
    minHeight: 50,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blue
  },
  primaryText: {
    color: colors.white,
    fontWeight: "900"
  },
  examBox: {
    gap: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    padding: 16
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10
  },
  progress: {
    color: colors.blue,
    fontWeight: "900"
  },
  section: {
    color: colors.gold,
    fontWeight: "900"
  },
  question: {
    color: colors.text,
    fontSize: 19,
    lineHeight: 26,
    fontWeight: "900"
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.panel,
    borderRadius: radii.md,
    padding: 13
  },
  optionSelected: {
    borderColor: colors.blue,
    backgroundColor: "rgba(59, 130, 246, 0.15)"
  },
  optionLetter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    textAlign: "center",
    textAlignVertical: "center",
    color: colors.text,
    backgroundColor: colors.cardAlt,
    fontWeight: "900"
  },
  optionLetterSelected: {
    backgroundColor: colors.blue
  },
  optionText: {
    flex: 1,
    color: colors.text,
    lineHeight: 20
  },
  navRow: {
    flexDirection: "row",
    gap: 10
  },
  navBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center"
  },
  navText: {
    color: colors.text,
    fontWeight: "900"
  },
  disabled: {
    opacity: 0.35
  },
  submitBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center"
  },
  resultBox: {
    gap: 12
  },
  score: {
    color: colors.text,
    fontSize: 48,
    fontWeight: "900",
    textAlign: "center"
  },
  resultTitle: {
    color: colors.muted,
    textAlign: "center",
    fontWeight: "800"
  },
  analysis: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: 13,
    gap: 8
  },
  correct: {
    borderColor: "rgba(16, 185, 129, 0.4)",
    backgroundColor: "rgba(16, 185, 129, 0.08)"
  },
  incorrect: {
    borderColor: "rgba(239, 68, 68, 0.38)",
    backgroundColor: "rgba(239, 68, 68, 0.08)"
  },
  analysisTitle: {
    color: colors.text,
    fontWeight: "900"
  },
  analysisText: {
    color: colors.muted
  },
  explanation: {
    color: colors.text,
    lineHeight: 20
  }
});
