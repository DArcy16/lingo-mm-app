import type { CEFRLevel } from "@/types/lesson";
import type {
  ListeningPlacementTask,
  PlacementBandId,
  PlacementResult,
  PlacementSkill,
  PlacementTaskOutcome,
  ReadingPlacementTask,
  WritingPlacementTask,
} from "@/types/placement";

export const CEFR_ORDER: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export const VOCAB_START_DAY_BY_LEVEL: Record<CEFRLevel, number> = {
  A1: 1,
  A2: 51,
  B1: 101,
  B2: 151,
  C1: 201,
  C2: 251,
};

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[’'`]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export function scoreListeningTask(
  task: ListeningPlacementTask,
  answer: string
): number {
  if (task.interactionMode === "mcq") {
    return answer === task.correctOptionId ? 100 : 0;
  }
  const cleaned = normalizeText(answer);
  if (!cleaned || !task.acceptedAnswers?.length) return 0;

  for (const accepted of task.acceptedAnswers) {
    const target = normalizeText(accepted);
    if (cleaned === target) return 100;
    const maxDist = target.length >= 6 ? 2 : target.length >= 4 ? 1 : 0;
    if (levenshtein(cleaned, target) <= maxDist) return 90;
  }
  return 0;
}

export function scoreSpeakingTranscript(
  targetText: string,
  spokenText: string
): number {
  const targetWords = normalizeText(targetText).split(" ").filter(Boolean);
  const spokenWords = normalizeText(spokenText).split(" ").filter(Boolean);
  if (targetWords.length === 0 || spokenWords.length === 0) return 0;

  const spokenSet = new Set(spokenWords);
  let matched = 0;
  for (const w of targetWords) {
    if (spokenSet.has(w)) {
      matched += 1;
      continue;
    }
    // Allow 1-char phonetic transcription tolerance for longer words
    if (
      w.length >= 5 &&
      spokenWords.some((sw) => levenshtein(w, sw) <= 1)
    ) {
      matched += 0.85;
    }
  }
  return Math.max(0, Math.min(100, Math.round((matched / targetWords.length) * 100)));
}

export function scoreReadingTask(
  task: ReadingPlacementTask,
  selectedOptionId: string
): number {
  return selectedOptionId === task.correctOptionId ? 100 : 0;
}

export function scoreWritingTask(
  task: WritingPlacementTask,
  response: string | string[]
): number {
  if (task.mode === "word_order") {
    const userWords = Array.isArray(response)
      ? response
      : String(response).trim().split(/\s+/).filter(Boolean);
    const target = task.correctOrder ?? [];
    if (target.length === 0 || userWords.length === 0) return 0;

    const exact =
      userWords.length === target.length &&
      userWords.every(
        (w, idx) => normalizeText(w) === normalizeText(target[idx])
      );
    if (exact) return 100;

    let posMatches = 0;
    for (let i = 0; i < Math.min(userWords.length, target.length); i++) {
      if (normalizeText(userWords[i]) === normalizeText(target[i])) {
        posMatches += 1;
      }
    }
    return Math.round((posMatches / target.length) * 70);
  }

  const text = Array.isArray(response) ? response.join(" ") : String(response);
  const normalized = normalizeText(text);
  if (!normalized) return 0;

  if (task.mode === "rewrite") {
    const accepted = task.acceptedRewrites ?? [];
    for (const candidate of accepted) {
      const target = normalizeText(candidate);
      if (normalized === target) return 100;
      if (levenshtein(normalized, target) <= 3) return 90;
    }
    // Partial score via required keywords + grammar patterns
    const kwScore = scoreKeywords(normalized, task.requiredKeywords ?? []);
    const patternScore = scoreGrammarPatterns(text, task.grammarPatterns ?? []);
    return Math.min(95, Math.round(kwScore * 0.5 + patternScore * 0.5));
  }

  // short_answer (Band 3: word count + keywords + grammar/register patterns)
  const words = normalized.split(" ").filter(Boolean);
  const minW = task.minWords ?? 15;
  const maxW = task.maxWords ?? 80;

  let lengthScore = 0;
  if (words.length >= minW && words.length <= maxW) {
    lengthScore = 100;
  } else if (words.length > 0 && words.length < minW) {
    lengthScore = Math.round((words.length / minW) * 80);
  } else if (words.length > maxW) {
    lengthScore = 85;
  }

  const kwScore = scoreKeywords(normalized, task.requiredKeywords ?? []);
  const patternScore = scoreGrammarPatterns(text, task.grammarPatterns ?? []);

  return Math.max(
    0,
    Math.min(100, Math.round(lengthScore * 0.3 + kwScore * 0.4 + patternScore * 0.3))
  );
}

function scoreKeywords(normalizedText: string, keywords: string[]): number {
  if (keywords.length === 0) return 100;
  let hits = 0;
  for (const kw of keywords) {
    const alternatives = kw.split("|").map((part) => normalizeText(part));
    if (alternatives.some((alt) => alt && normalizedText.includes(alt))) {
      hits += 1;
    }
  }
  return Math.round((hits / keywords.length) * 100);
}

function scoreGrammarPatterns(rawText: string, patterns: string[]): number {
  if (patterns.length === 0) return 100;
  let hits = 0;
  for (const pat of patterns) {
    try {
      const regex = new RegExp(pat, "i");
      if (regex.test(rawText)) hits += 1;
    } catch {
      // Ignore malformed pattern
    }
  }
  return Math.round((hits / patterns.length) * 100);
}

export function computeBandScore(
  outcomes: PlacementTaskOutcome[],
  band: PlacementBandId
): number {
  const bandOutcomes = outcomes.filter((o) => o.band === band && !o.skipped);
  if (bandOutcomes.length === 0) return 0;
  const total = bandOutcomes.reduce((sum, o) => sum + o.score, 0);
  return Math.round(total / bandOutcomes.length);
}

export type AdaptiveDecision =
  | { action: "finish"; assignedLevel: CEFRLevel }
  | { action: "offer_band2"; provisionalLevel: "A2" }
  | { action: "advance"; nextBand: PlacementBandId };

export function evaluateBandTransition(
  completedBand: PlacementBandId,
  bandScore: number
): AdaptiveDecision {
  if (completedBand === "band1") {
    if (bandScore < 50) return { action: "finish", assignedLevel: "A1" };
    if (bandScore <= 75) return { action: "offer_band2", provisionalLevel: "A2" };
    return { action: "advance", nextBand: "band2" };
  }

  if (completedBand === "band2") {
    if (bandScore < 50) return { action: "finish", assignedLevel: "A2" };
    if (bandScore <= 75) return { action: "finish", assignedLevel: "B1" };
    return { action: "advance", nextBand: "band3" };
  }

  // Band 3 determines B2 vs C1 vs C2
  if (bandScore < 55) return { action: "finish", assignedLevel: "B2" };
  if (bandScore <= 80) return { action: "finish", assignedLevel: "C1" };
  return { action: "finish", assignedLevel: "C2" };
}

export function computeFinalPlacementResult(
  outcomes: PlacementTaskOutcome[],
  assignedLevel: CEFRLevel,
  speakingSkipped: boolean
): PlacementResult {
  const skills: PlacementSkill[] = ["listening", "speaking", "reading", "writing"];
  const skillScores: Record<PlacementSkill, number> = {
    listening: 0,
    speaking: 0,
    reading: 0,
    writing: 0,
  };

  for (const skill of skills) {
    const entries = outcomes.filter((o) => o.skill === skill && !o.skipped);
    if (entries.length > 0) {
      skillScores[skill] = Math.round(
        entries.reduce((sum, item) => sum + item.score, 0) / entries.length
      );
    }
  }

  return {
    level: assignedLevel,
    skillScores,
    speakingSkipped,
    takenAt: new Date().toISOString(),
  };
}
