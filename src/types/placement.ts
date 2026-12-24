import type { CEFRLevel } from "@/types/lesson";

export type PlacementBandId = "band1" | "band2" | "band3";
export type PlacementSkill = "listening" | "speaking" | "reading" | "writing";

export interface PlacementBaseTask {
  id: string;
  band: PlacementBandId;
  skill: PlacementSkill;
  titleEn: string;
  instructionEn: string;
}

export interface ListeningPlacementTask extends PlacementBaseTask {
  skill: "listening";
  taskType: "listening_dictation" | "listening_detail";
  speechRate: number; // 0.85 (Band 1), 1.0 (Band 2), 1.1 (Band 3)
  contextEn: string;
  audioLines: Array<{
    speaker: string;
    text: string;
  }>;
  promptEn: string;
  interactionMode: "mcq" | "fill";
  options?: Array<{
    id: string;
    text: string;
  }>;
  correctOptionId?: string;
  sentenceBefore?: string;
  sentenceAfter?: string;
  acceptedAnswers?: string[];
}

export interface SpeakingPlacementTask extends PlacementBaseTask {
  skill: "speaking";
  taskType: "speaking_read_aloud";
  speechRate: number;
  contextEn: string;
  targetText: string;
  keyWords: string[];
}

export interface ReadingPlacementTask extends PlacementBaseTask {
  skill: "reading";
  taskType: "reading_evidence";
  format: "menu" | "chat" | "email" | "editorial";
  headerEn: string;
  senderOrSource?: string;
  passage: string[];
  promptEn: string;
  options: Array<{
    id: string;
    text: string;
  }>;
  correctOptionId: string;
}

export interface WritingPlacementTask extends PlacementBaseTask {
  skill: "writing";
  taskType: "writing_task";
  mode: "word_order" | "rewrite" | "short_answer";
  promptEn: string;
  // Band 1: word_order
  scrambledWords?: string[];
  correctOrder?: string[];
  // Band 2: rewrite / error correction
  sourceSentence?: string;
  acceptedRewrites?: string[];
  // Band 2 & Band 3: keyword / grammar pattern scoring
  requiredKeywords?: string[];
  grammarPatterns?: string[];
  minWords?: number;
  maxWords?: number;
  modelAnswerEn?: string;
}

export type PlacementTask =
  | ListeningPlacementTask
  | SpeakingPlacementTask
  | ReadingPlacementTask
  | WritingPlacementTask;

export interface PlacementBand {
  id: PlacementBandId;
  labelEn: string;
  labelMm: string;
  cefrRange: string;
  tasks: PlacementTask[];
}

export interface PlacementLevelDescription {
  titleEn: string;
  titleMm: string;
  summaryEn: string;
  summaryMm: string;
  startingVocabDay: number;
}

export interface PlacementTestData {
  version: string;
  titleEn: string;
  titleMm: string;
  subtitleEn: string;
  subtitleMm: string;
  estimatedMinutes: number;
  bands: {
    band1: PlacementBand;
    band2: PlacementBand;
    band3: PlacementBand;
  };
  levelDescriptions: Record<CEFRLevel, PlacementLevelDescription>;
}

export interface PlacementTaskOutcome {
  taskId: string;
  band: PlacementBandId;
  skill: PlacementSkill;
  score: number; // 0 - 100
  skipped?: boolean;
}

export interface PlacementResult {
  level: CEFRLevel;
  skillScores: Record<PlacementSkill, number>;
  speakingSkipped?: boolean;
  takenAt: string;
}
