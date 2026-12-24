import type { CEFRLevel } from "./lesson";

export interface DailyVocabWord {
  id: string;
  word: string;
  partOfSpeech: string;
  phonetic: string;
  mmMeaning: string;
  exampleEn: string;
  exampleMm: string;
  usageTipMm?: string;
}

export interface DailyVocabPack {
  day: number; // 1 to 300
  level: CEFRLevel;
  themeEn: string;
  themeMm: string;
  words: DailyVocabWord[];
}

export function getVocabLevelForDay(day: number): CEFRLevel {
  const safeDay = Math.max(1, Math.min(300, Math.floor(day)));
  if (safeDay <= 50) return "A1";
  if (safeDay <= 100) return "A2";
  if (safeDay <= 150) return "B1";
  if (safeDay <= 200) return "B2";
  if (safeDay <= 250) return "C1";
  return "C2";
}

export function getVocabJsonPathForDay(day: number): string {
  const level = getVocabLevelForDay(day).toLowerCase();
  return `/data/vocab/${level}.json`;
}
