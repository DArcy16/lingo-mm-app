import type { CEFRLevel } from "@/types/lesson";
import type { DailyVocabPack } from "@/types/vocab";
import { CEFR_ORDER } from "@/lib/placementScoring";

export const VOCAB_DAYS_PER_LEVEL = 50;
export const VOCAB_TOTAL_DAYS = 300;

export const VOCAB_LEVEL_GLOBAL_START_DAY: Record<CEFRLevel, number> = {
  A1: 1,
  A2: 51,
  B1: 101,
  B2: 151,
  C1: 201,
  C2: 251,
};

export interface ResolvedVocabTarget {
  /** User's personal day counter starting at 1 for their chosen vocabStartLevel */
  userDayCount: number;
  /** The level the user chose to start their vocab journey from */
  vocabStartLevel: CEFRLevel;
  /** Actual CEFR level of the pack (advances seamlessly past Day 50) */
  effectiveLevel: CEFRLevel;
  /** Global pack day (1–300) inside the JSON pack */
  globalDay: number;
  /** 0-based index inside the level's JSON file (0–49) */
  indexInFile: number;
  /** Static JSON file path under public/ */
  jsonPath: string;
  /** Unique completion key so switching levels never collides with earlier progress */
  packId: string;
  /** Formatted UI badge label, e.g. "Day 1 • B1 Vocab" */
  displayBadge: string;
}

/**
 * Maps (vocabStartLevel, vocabDayCount) to the exact vocab JSON file and entry.
 *
 * Examples:
 * - ("A1", 1)  -> a1.json index 0  (globalDay 1,   effectiveLevel A1)
 * - ("A2", 1)  -> a2.json index 0  (globalDay 51,  effectiveLevel A2)
 * - ("B1", 1)  -> b1.json index 0  (globalDay 101, effectiveLevel B1)
 * - ("B1", 50) -> b1.json index 49 (globalDay 150, effectiveLevel B1)
 * - ("B1", 51) -> b2.json index 0  (globalDay 151, effectiveLevel B2)
 * - ("C2", 1)  -> c2.json index 0  (globalDay 251, effectiveLevel C2)
 */
export function resolveVocabTarget(
  vocabStartLevel: CEFRLevel,
  vocabDayCount: number
): ResolvedVocabTarget {
  const safeStartLevel: CEFRLevel = CEFR_ORDER.includes(vocabStartLevel)
    ? vocabStartLevel
    : "A1";
  const safeDayCount = Math.max(1, Math.floor(Number.isFinite(vocabDayCount) ? vocabDayCount : 1));
  const startOffset = VOCAB_LEVEL_GLOBAL_START_DAY[safeStartLevel] - 1;
  const maxDaysFromStart = VOCAB_TOTAL_DAYS - startOffset;
  const clampedUserDay = Math.min(safeDayCount, maxDaysFromStart);
  const globalDay = Math.min(VOCAB_TOTAL_DAYS, startOffset + clampedUserDay);

  const levelIdx = Math.min(
    CEFR_ORDER.length - 1,
    Math.floor((globalDay - 1) / VOCAB_DAYS_PER_LEVEL)
  );
  const effectiveLevel = CEFR_ORDER[levelIdx];
  const indexInFile = (globalDay - 1) % VOCAB_DAYS_PER_LEVEL;
  const jsonPath = `/data/vocab/${effectiveLevel.toLowerCase()}.json`;
  const packId = `${effectiveLevel.toLowerCase()}-d${globalDay}`;

  return {
    userDayCount: clampedUserDay,
    vocabStartLevel: safeStartLevel,
    effectiveLevel,
    globalDay,
    indexInFile,
    jsonPath,
    packId,
    displayBadge: `Day ${clampedUserDay} • ${effectiveLevel} Vocab`,
  };
}

export interface LoadedVocabResult {
  target: ResolvedVocabTarget;
  pack: DailyVocabPack;
}

export async function loadVocabPack(
  vocabStartLevel: CEFRLevel,
  vocabDayCount: number
): Promise<LoadedVocabResult> {
  const target = resolveVocabTarget(vocabStartLevel, vocabDayCount);
  const res = await fetch(target.jsonPath);
  if (!res.ok) {
    throw new Error(`Vocab pack file not found (${target.jsonPath})`);
  }
  const packs = (await res.json()) as DailyVocabPack[];
  if (!Array.isArray(packs) || packs.length === 0) {
    throw new Error(`Vocab pack file is empty (${target.jsonPath})`);
  }

  const found =
    packs.find((p) => p.day === target.globalDay) ??
    packs[target.indexInFile] ??
    null;

  if (!found) {
    throw new Error(
      `Day ${target.userDayCount} (${target.effectiveLevel}, global Day ${target.globalDay}) is not populated yet inside ${target.jsonPath}.`
    );
  }

  return { target, pack: found };
}
