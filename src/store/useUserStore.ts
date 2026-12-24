"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  CEFRLevel,
  LessonMeta,
  Manifest,
  SavedNote,
  SrsItem,
  StreakStatus,
  UserProgress,
} from "@/types/lesson";
import { CEFR_ORDER } from "@/lib/placementScoring";
import { resolveVocabTarget } from "@/lib/vocabLoader";

const STORAGE_KEY = "mingalar-english-progress-v1";
const SRS_INTERVALS: Array<1 | 3 | 7 | 14> = [1, 3, 7, 14];

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, "0");
  const nd = String(dt.getDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}

function daysBetweenISO(olderISO: string, newerISO: string): number {
  const [y1, m1, d1] = olderISO.split("-").map(Number);
  const [y2, m2, d2] = newerISO.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / (1000 * 60 * 60 * 24));
}

export const DEFAULT_USER_PROGRESS: UserProgress = {
  nickname: "",
  currentLevel: "A1",
  completedLessons: [],
  lessonScores: {},
  xp: 0,
  streakCount: 0,
  lastActiveDate: null,
  mmAssistEnabled: true,
  savedNotes: [],
  srsQueue: [],
  recommendedLevel: null,
  vocabStartLevel: "A1",
  vocabDayCount: 1,
  completedVocabIds: [],
  currentVocabDay: 1,
  completedVocabDays: [],
  lastVocabDate: null,
  dailyTasks: {
    date: null,
    vocabDone: false,
    lessonDone: false,
    reviewDone: false,
  },
  placementResult: null,
  unlockedLevels: ["A1"],
  placedOutLevels: [],
};

const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

function sanitizeProgress(raw: unknown): UserProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const nickname =
    typeof obj.nickname === "string" ? obj.nickname.trim().slice(0, 20) : "";

  const currentLevel = VALID_LEVELS.includes(obj.currentLevel as CEFRLevel)
    ? (obj.currentLevel as CEFRLevel)
    : "A1";

  const completedLessons = Array.isArray(obj.completedLessons)
    ? obj.completedLessons.filter((id): id is string => typeof id === "string")
    : [];

  const lessonScores: Record<string, number> = {};
  if (obj.lessonScores && typeof obj.lessonScores === "object") {
    for (const [key, val] of Object.entries(obj.lessonScores as Record<string, unknown>)) {
      if (typeof val === "number" && Number.isFinite(val)) {
        lessonScores[key] = Math.max(0, Math.min(100, Math.round(val)));
      }
    }
  }

  const xp =
    typeof obj.xp === "number" && Number.isFinite(obj.xp) && obj.xp >= 0
      ? Math.floor(obj.xp)
      : 0;

  const streakCount =
    typeof obj.streakCount === "number" &&
    Number.isFinite(obj.streakCount) &&
    obj.streakCount >= 0
      ? Math.floor(obj.streakCount)
      : 0;

  const lastActiveDate =
    typeof obj.lastActiveDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastActiveDate)
      ? obj.lastActiveDate
      : null;

  const mmAssistEnabled =
    typeof obj.mmAssistEnabled === "boolean" ? obj.mmAssistEnabled : true;

  const savedNotes: SavedNote[] = Array.isArray(obj.savedNotes)
    ? obj.savedNotes.filter(
        (n): n is SavedNote =>
          Boolean(n) &&
          typeof n === "object" &&
          typeof (n as SavedNote).id === "string" &&
          typeof (n as SavedNote).lessonId === "string" &&
          typeof (n as SavedNote).en === "string" &&
          typeof (n as SavedNote).mm === "string" &&
          typeof (n as SavedNote).savedAt === "string"
      )
    : [];

  const srsQueue: SrsItem[] = Array.isArray(obj.srsQueue)
    ? obj.srsQueue
        .filter(
          (item): item is SrsItem =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as SrsItem).id === "string" &&
            typeof (item as SrsItem).term === "string" &&
            typeof (item as SrsItem).meaningMm === "string" &&
            typeof (item as SrsItem).lessonId === "string" &&
            typeof (item as SrsItem).nextReviewDate === "string"
        )
        .map((item) => ({
          ...item,
          intervalDays: SRS_INTERVALS.includes(item.intervalDays)
            ? item.intervalDays
            : 1,
          mastered: Boolean(item.mastered),
        }))
    : [];

  const currentVocabDay =
    typeof obj.currentVocabDay === "number" &&
    Number.isFinite(obj.currentVocabDay) &&
    obj.currentVocabDay >= 1
      ? Math.min(300, Math.floor(obj.currentVocabDay))
      : 1;

  const completedVocabDays = Array.isArray(obj.completedVocabDays)
    ? Array.from(
        new Set(
          obj.completedVocabDays
            .filter((d): d is number => typeof d === "number" && Number.isFinite(d) && d >= 1 && d <= 300)
            .map((d) => Math.floor(d))
        )
      )
    : [];

  const lastVocabDate =
    typeof obj.lastVocabDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastVocabDate)
      ? obj.lastVocabDate
      : null;

  const rawDaily =
    obj.dailyTasks && typeof obj.dailyTasks === "object"
      ? (obj.dailyTasks as Record<string, unknown>)
      : null;

  const dailyTasks = {
    date:
      rawDaily &&
      typeof rawDaily.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(rawDaily.date)
        ? rawDaily.date
        : null,
    vocabDone: Boolean(rawDaily?.vocabDone),
    lessonDone: Boolean(rawDaily?.lessonDone),
    reviewDone: Boolean(rawDaily?.reviewDone),
  };

  let placementResult: UserProgress["placementResult"] = null;
  if (obj.placementResult && typeof obj.placementResult === "object") {
    const pr = obj.placementResult as Record<string, unknown>;
    if (
      VALID_LEVELS.includes(pr.level as CEFRLevel) &&
      pr.skillScores &&
      typeof pr.skillScores === "object" &&
      typeof pr.takenAt === "string"
    ) {
      const scores: Record<string, number> = {};
      for (const [k, v] of Object.entries(pr.skillScores as Record<string, unknown>)) {
        if (typeof v === "number" && Number.isFinite(v)) {
          scores[k] = Math.max(0, Math.min(100, Math.round(v)));
        }
      }
      placementResult = {
        level: pr.level as CEFRLevel,
        skillScores: scores,
        speakingSkipped: Boolean(pr.speakingSkipped),
        takenAt: pr.takenAt,
      };
    }
  }

  const unlockedLevels: CEFRLevel[] = Array.isArray(obj.unlockedLevels)
    ? Array.from(
        new Set([
          "A1" as CEFRLevel,
          ...obj.unlockedLevels.filter((l): l is CEFRLevel =>
            VALID_LEVELS.includes(l as CEFRLevel)
          ),
        ])
      )
    : ["A1"];

  const placedOutLevels: CEFRLevel[] = Array.isArray(obj.placedOutLevels)
    ? Array.from(
        new Set(
          obj.placedOutLevels.filter((l): l is CEFRLevel =>
            VALID_LEVELS.includes(l as CEFRLevel)
          )
        )
      )
    : [];

  const recommendedLevel: CEFRLevel | null = VALID_LEVELS.includes(
    obj.recommendedLevel as CEFRLevel
  )
    ? (obj.recommendedLevel as CEFRLevel)
    : placementResult?.level ?? null;

  const vocabStartLevel: CEFRLevel = VALID_LEVELS.includes(
    obj.vocabStartLevel as CEFRLevel
  )
    ? (obj.vocabStartLevel as CEFRLevel)
    : "A1";

  const vocabDayCount =
    typeof obj.vocabDayCount === "number" &&
    Number.isFinite(obj.vocabDayCount) &&
    obj.vocabDayCount >= 1
      ? Math.min(300, Math.floor(obj.vocabDayCount))
      : typeof obj.vocabStartLevel === "undefined"
      ? currentVocabDay
      : 1;

  const completedVocabIds = Array.isArray(obj.completedVocabIds)
    ? Array.from(
        new Set(
          obj.completedVocabIds.filter(
            (id): id is string => typeof id === "string" && id.trim().length > 0
          )
        )
      )
    : completedVocabDays.map((d) => {
        const resolved = resolveVocabTarget("A1", d);
        return resolved.packId;
      });

  const resolvedCurrent = resolveVocabTarget(vocabStartLevel, vocabDayCount);

  return {
    nickname,
    currentLevel,
    completedLessons: Array.from(new Set(completedLessons)),
    lessonScores,
    xp,
    streakCount,
    lastActiveDate,
    mmAssistEnabled,
    savedNotes,
    srsQueue,
    recommendedLevel,
    vocabStartLevel,
    vocabDayCount: resolvedCurrent.userDayCount,
    completedVocabIds,
    currentVocabDay: resolvedCurrent.globalDay,
    completedVocabDays,
    lastVocabDate,
    dailyTasks,
    placementResult,
    unlockedLevels,
    placedOutLevels,
  };
}

export interface DailyTaskSummary {
  nextLesson: LessonMeta | null;
  dueReviews: SrsItem[];
  totalDueReviews: number;
}

export interface UserStoreContextValue {
  progress: UserProgress;
  manifest: Manifest | null;
  manifestLoading: boolean;
  hydrated: boolean;
  isHydrated: boolean;
  nickname: string;
  setNickname: (name: string) => void;
  dailyTask: DailyTaskSummary;
  dueSrsItems: SrsItem[];
  dailyVocabDone: boolean;
  dailyLessonDone: boolean;
  dailyReviewDone: boolean;
  dailyProgressPercent: 0 | 33 | 67 | 100;
  streakStatus: StreakStatus;
  setCurrentLevel: (level: CEFRLevel) => void;
  setVocabStartLevel: (level: CEFRLevel) => void;
  savePlacementRecommendation: (
    level: CEFRLevel,
    result: NonNullable<UserProgress["placementResult"]>
  ) => void;
  applyPlacementSkip: (
    level: CEFRLevel,
    options: { skipLessons: boolean; skipVocab: boolean },
    result?: NonNullable<UserProgress["placementResult"]>
  ) => void;
  applyPlacementLevel: (
    level: CEFRLevel,
    result?: NonNullable<UserProgress["placementResult"]>
  ) => void;
  completeLesson: (lessonId: string, scorePercent: number, xpReward: number) => void;
  setMmAssistEnabled: (enabled: boolean) => void;
  toggleMmAssist: () => void;
  addSrsItem: (item: {
    term: string;
    meaningMm: string;
    exampleEn?: string;
    lessonId: string;
  }) => void;
  reviewSrsItem: (itemId: string, remembered: boolean) => void;
  awardReviewXp: (xpAmount: number) => void;
  completeVocabDay: (dayCount: number, xp?: number, packId?: string) => void;
  saveNote: (note: { lessonId: string; en: string; mm: string }) => void;
  removeNote: (noteId: string) => void;
  exportProgressJson: () => string;
  downloadProgressJson: () => void;
  importProgressJson: (jsonString: string) => { ok: boolean; error?: string };
  resetProgress: () => void;
  findLessonById: (lessonId: string) => {
    lesson: LessonMeta;
    unitId: string;
    unitTitleEn: string;
    unitTitleMm: string;
    level: CEFRLevel;
  } | null;
}

const UserStoreContext = createContext<UserStoreContextValue | undefined>(undefined);

export function UserStoreProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<UserProgress>(DEFAULT_USER_PROGRESS);
  const [hydrated, setHydrated] = useState(false);
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [manifestLoading, setManifestLoading] = useState(true);

  // Hydrate user progress from localStorage safely
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = sanitizeProgress(JSON.parse(raw));
        if (parsed) {
          const today = getTodayISO();
          const daysAgo = parsed.lastActiveDate
            ? daysBetweenISO(parsed.lastActiveDate, today)
            : null;
          const brokenStreak = daysAgo !== null && daysAgo >= 2;
          const staleTasks = parsed.dailyTasks.date !== today;
          setProgress({
            ...parsed,
            streakCount: brokenStreak ? 0 : parsed.streakCount,
            dailyTasks: staleTasks
              ? { date: today, vocabDone: parsed.lastVocabDate === today, lessonDone: false, reviewDone: false }
              : parsed.dailyTasks,
          });
        }
      }
    } catch {
      // Ignore invalid JSON or restricted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist changes to localStorage once hydrated
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore quota or storage restriction errors
    }
  }, [progress, hydrated]);

  // Load static curriculum manifest once on client
  useEffect(() => {
    let active = true;
    fetch("/data/manifest.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Manifest fetch failed: ${res.status}`);
        return res.json() as Promise<Manifest>;
      })
      .then((data) => {
        if (active) setManifest(data);
      })
      .catch(() => {
        if (active) setManifest(null);
      })
      .finally(() => {
        if (active) setManifestLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setNickname = useCallback((name: string) => {
    const cleaned = name.trim().slice(0, 20);
    setProgress((prev) => ({ ...prev, nickname: cleaned }));
  }, []);

  const setCurrentLevel = useCallback((level: CEFRLevel) => {
    setProgress((prev) => ({ ...prev, currentLevel: level }));
  }, []);

  const setVocabStartLevel = useCallback((level: CEFRLevel) => {
    const target = resolveVocabTarget(level, 1);
    setProgress((prev) => ({
      ...prev,
      vocabStartLevel: level,
      vocabDayCount: 1,
      currentVocabDay: target.globalDay,
    }));
  }, []);

  const savePlacementRecommendation = useCallback(
    (
      level: CEFRLevel,
      result: NonNullable<UserProgress["placementResult"]>
    ) => {
      setProgress((prev) => ({
        ...prev,
        recommendedLevel: level,
        placementResult: result,
      }));
    },
    []
  );

  const applyPlacementSkip = useCallback(
    (
      level: CEFRLevel,
      options: { skipLessons: boolean; skipVocab: boolean },
      result?: NonNullable<UserProgress["placementResult"]>
    ) => {
      const targetIdx = CEFR_ORDER.indexOf(level);
      const levelsUpTo = CEFR_ORDER.slice(0, Math.max(0, targetIdx) + 1);
      const earlierLevels = CEFR_ORDER.slice(0, Math.max(0, targetIdx));
      const vocabTarget = resolveVocabTarget(level, 1);

      setProgress((prev) => {
        const nextRecommended =
          result?.level ?? prev.recommendedLevel ?? level;

        return {
          ...prev,
          recommendedLevel: nextRecommended,
          placementResult: result ?? prev.placementResult,
          ...(options.skipLessons
            ? {
                currentLevel: level,
                unlockedLevels: Array.from(
                  new Set([...prev.unlockedLevels, ...levelsUpTo])
                ),
                placedOutLevels: Array.from(
                  new Set([...prev.placedOutLevels, ...earlierLevels])
                ),
              }
            : {}),
          ...(options.skipVocab
            ? {
                vocabStartLevel: level,
                vocabDayCount: 1,
                currentVocabDay: vocabTarget.globalDay,
              }
            : {}),
        };
      });
    },
    []
  );

  const applyPlacementLevel = useCallback(
    (
      level: CEFRLevel,
      result?: NonNullable<UserProgress["placementResult"]>
    ) => {
      applyPlacementSkip(level, { skipLessons: true, skipVocab: true }, result);
    },
    [applyPlacementSkip]
  );

  const setMmAssistEnabled = useCallback((enabled: boolean) => {
    setProgress((prev) => ({ ...prev, mmAssistEnabled: enabled }));
  }, []);

  const toggleMmAssist = useCallback(() => {
    setProgress((prev) => ({ ...prev, mmAssistEnabled: !prev.mmAssistEnabled }));
  }, []);

  const completeLesson = useCallback(
    (lessonId: string, scorePercent: number, xpReward: number) => {
      const clampedScore = Math.max(0, Math.min(100, Math.round(scorePercent)));
      const today = getTodayISO();

      setProgress((prev) => {
        const alreadyCompleted = prev.completedLessons.includes(lessonId);
        const completedLessons = alreadyCompleted
          ? prev.completedLessons
          : [...prev.completedLessons, lessonId];

        const prevBest = prev.lessonScores[lessonId] ?? 0;
        const lessonScores = {
          ...prev.lessonScores,
          [lessonId]: Math.max(prevBest, clampedScore),
        };

        // Award full XP first time, small practice bonus on repeats
        const earnedXp = alreadyCompleted ? Math.round(xpReward * 0.25) : xpReward;

        // Update streak count safely based on calendar days
        let streakCount = prev.streakCount;
        if (!prev.lastActiveDate) {
          streakCount = 1;
        } else {
          const diff = daysBetweenISO(prev.lastActiveDate, today);
          if (diff === 1) {
            streakCount = prev.streakCount + 1;
          } else if (diff > 1) {
            streakCount = 1;
          } else if (diff === 0 && streakCount === 0) {
            streakCount = 1;
          }
        }

        const baseTasks =
          prev.dailyTasks.date === today
            ? prev.dailyTasks
            : { date: today, vocabDone: false, lessonDone: false, reviewDone: false };

        return {
          ...prev,
          completedLessons,
          lessonScores,
          xp: prev.xp + earnedXp,
          streakCount,
          lastActiveDate: today,
          dailyTasks: { ...baseTasks, lessonDone: true },
        };
      });
    },
    []
  );

  const addSrsItem = useCallback(
    (item: {
      term: string;
      meaningMm: string;
      exampleEn?: string;
      lessonId: string;
    }) => {
      const today = getTodayISO();
      const normalized = item.term.trim().toLowerCase();

      setProgress((prev) => {
        const existing = prev.srsQueue.find(
          (entry) => entry.term.trim().toLowerCase() === normalized
        );
        if (existing) {
          // Reset due date so learner reviews it again soon
          return {
            ...prev,
            srsQueue: prev.srsQueue.map((entry) =>
              entry.id === existing.id
                ? {
                    ...entry,
                    intervalDays: 1,
                    nextReviewDate: addDaysISO(today, 1),
                    mastered: false,
                  }
                : entry
            ),
          };
        }

        const newItem: SrsItem = {
          id: `srs-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          term: item.term.trim(),
          meaningMm: item.meaningMm.trim(),
          exampleEn: item.exampleEn?.trim(),
          lessonId: item.lessonId,
          intervalDays: 1,
          nextReviewDate: addDaysISO(today, 1),
          mastered: false,
        };

        return {
          ...prev,
          srsQueue: [newItem, ...prev.srsQueue],
        };
      });
    },
    []
  );

  const reviewSrsItem = useCallback((itemId: string, remembered: boolean) => {
    const today = getTodayISO();
    setProgress((prev) => ({
      ...prev,
      srsQueue: prev.srsQueue.map((item) => {
        if (item.id !== itemId) return item;

        if (!remembered) {
          return {
            ...item,
            intervalDays: 1,
            nextReviewDate: addDaysISO(today, 1),
            mastered: false,
          };
        }

        // Advance interval: 1d -> 3d -> 7d -> 14d (mastered after 7d/14d pass)
        const currentIdx = SRS_INTERVALS.indexOf(item.intervalDays);
        if (currentIdx === -1 || currentIdx === 0) {
          return {
            ...item,
            intervalDays: 3,
            nextReviewDate: addDaysISO(today, 3),
            mastered: false,
          };
        }
        if (currentIdx === 1) {
          return {
            ...item,
            intervalDays: 7,
            nextReviewDate: addDaysISO(today, 7),
            mastered: false,
          };
        }
        if (currentIdx >= 2) {
          return {
            ...item,
            intervalDays: 14,
            nextReviewDate: addDaysISO(today, 14),
            mastered: true,
          };
        }
        return {
          ...item,
          intervalDays: 14,
          nextReviewDate: addDaysISO(today, 14),
          mastered: true,
        };
      }),
    }));
  }, []);

  const awardReviewXp = useCallback((xpAmount: number) => {
    const safeXp = Math.max(0, Math.round(xpAmount));
    if (safeXp === 0) return;
    const today = getTodayISO();
    setProgress((prev) => {
      let streakCount = prev.streakCount;
      if (!prev.lastActiveDate) {
        streakCount = 1;
      } else {
        const diff = daysBetweenISO(prev.lastActiveDate, today);
        if (diff === 1) streakCount = prev.streakCount + 1;
        else if (diff > 1) streakCount = 1;
        else if (diff === 0 && streakCount === 0) streakCount = 1;
      }
      const baseTasks =
        prev.dailyTasks.date === today
          ? prev.dailyTasks
          : { date: today, vocabDone: false, lessonDone: false, reviewDone: false };

      return {
        ...prev,
        xp: prev.xp + safeXp,
        streakCount,
        lastActiveDate: today,
        dailyTasks: { ...baseTasks, reviewDone: true },
      };
    });
  }, []);

  const completeVocabDay = useCallback(
    (dayCount: number, xpReward = 30, explicitPackId?: string) => {
      const safeDayCount = Math.max(1, Math.min(300, Math.floor(dayCount)));
      const today = getTodayISO();

      setProgress((prev) => {
        const resolved = resolveVocabTarget(prev.vocabStartLevel, safeDayCount);
        const completionKey = explicitPackId ?? resolved.packId;
        const alreadyDone = prev.completedVocabIds.includes(completionKey);
        const completedVocabIds = alreadyDone
          ? prev.completedVocabIds
          : [...prev.completedVocabIds, completionKey];

        const completedVocabDays = prev.completedVocabDays.includes(resolved.globalDay)
          ? prev.completedVocabDays
          : [...prev.completedVocabDays, resolved.globalDay];

        const nextUserDayCount =
          safeDayCount >= prev.vocabDayCount
            ? resolveVocabTarget(prev.vocabStartLevel, safeDayCount + 1).userDayCount
            : prev.vocabDayCount;
        const nextResolved = resolveVocabTarget(prev.vocabStartLevel, nextUserDayCount);

        let streakCount = prev.streakCount;
        if (!prev.lastActiveDate) {
          streakCount = 1;
        } else {
          const diff = daysBetweenISO(prev.lastActiveDate, today);
          if (diff === 1) streakCount = prev.streakCount + 1;
          else if (diff > 1) streakCount = 1;
          else if (diff === 0 && streakCount === 0) streakCount = 1;
        }

        const baseTasks =
          prev.dailyTasks.date === today
            ? prev.dailyTasks
            : { date: today, vocabDone: false, lessonDone: false, reviewDone: false };

        return {
          ...prev,
          completedVocabIds,
          completedVocabDays,
          vocabDayCount: nextUserDayCount,
          currentVocabDay: nextResolved.globalDay,
          lastVocabDate: today,
          xp: prev.xp + (alreadyDone ? Math.round(xpReward * 0.35) : xpReward),
          streakCount,
          lastActiveDate: today,
          dailyTasks: { ...baseTasks, vocabDone: true },
        };
      });
    },
    []
  );

  const saveNote = useCallback(
    (note: { lessonId: string; en: string; mm: string }) => {
      const entry: SavedNote = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        lessonId: note.lessonId,
        en: note.en,
        mm: note.mm,
        savedAt: new Date().toISOString(),
      };
      setProgress((prev) => ({
        ...prev,
        savedNotes: [entry, ...prev.savedNotes],
      }));
    },
    []
  );

  const removeNote = useCallback((noteId: string) => {
    setProgress((prev) => ({
      ...prev,
      savedNotes: prev.savedNotes.filter((n) => n.id !== noteId),
    }));
  }, []);

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(
      {
        app: "mingalar-english",
        schemaVersion: "1.0.0",
        exportedAt: new Date().toISOString(),
        progress,
      },
      null,
      2
    );
  }, [progress]);

  const downloadProgressJson = useCallback(() => {
    const content = exportProgressJson();
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mingalar-english-progress-${getTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [exportProgressJson]);

  const importProgressJson = useCallback(
    (jsonString: string): { ok: boolean; error?: string } => {
      try {
        const raw = JSON.parse(jsonString) as Record<string, unknown>;
        const payload =
          raw && typeof raw === "object" && "progress" in raw ? raw.progress : raw;
        const validated = sanitizeProgress(payload);
        if (!validated) {
          return {
            ok: false,
            error: "Invalid progress JSON structure.",
          };
        }
        setProgress(validated);
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: "Could not parse JSON file. Please select a valid backup.",
        };
      }
    },
    []
  );

  const resetProgress = useCallback(() => {
    setProgress(DEFAULT_USER_PROGRESS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const findLessonById = useCallback(
    (lessonId: string) => {
      if (!manifest) return null;
      for (const lvl of manifest.levels) {
        for (const unit of lvl.units) {
          const found = unit.lessons.find((l) => l.lessonId === lessonId);
          if (found) {
            return {
              lesson: found,
              unitId: unit.unitId,
              unitTitleEn: unit.unitTitleEn,
              unitTitleMm: unit.unitTitleMm,
              level: lvl.level,
            };
          }
        }
      }
      return null;
    },
    [manifest]
  );

  const dueSrsItems = useMemo(() => {
    const today = getTodayISO();
    return progress.srsQueue.filter(
      (item) => !item.mastered && item.nextReviewDate <= today
    );
  }, [progress.srsQueue]);

  const dailyTask = useMemo<DailyTaskSummary>(() => {
    let nextLesson: LessonMeta | null = null;

    if (manifest) {
      const completedSet = new Set(progress.completedLessons);

      // Prefer first uncompleted lesson in user's currentLevel
      const currentLevelData = manifest.levels.find(
        (l) => l.level === progress.currentLevel
      );
      if (currentLevelData) {
        outerCurrent: for (const unit of currentLevelData.units) {
          for (const lesson of unit.lessons) {
            if (!completedSet.has(lesson.lessonId)) {
              nextLesson = lesson;
              break outerCurrent;
            }
          }
        }
      }

      // Fallback to first uncompleted lesson across entire curriculum
      if (!nextLesson) {
        outerAll: for (const lvl of manifest.levels) {
          for (const unit of lvl.units) {
            for (const lesson of unit.lessons) {
              if (!completedSet.has(lesson.lessonId)) {
                nextLesson = lesson;
                break outerAll;
              }
            }
          }
        }
      }
    }

    return {
      nextLesson,
      dueReviews: dueSrsItems.slice(0, 5),
      totalDueReviews: dueSrsItems.length,
    };
  }, [manifest, progress.completedLessons, progress.currentLevel, dueSrsItems]);

  const todayISO = getTodayISO();
  const isTodayTasks = progress.dailyTasks.date === todayISO;
  const dailyVocabDone =
    (isTodayTasks && progress.dailyTasks.vocabDone) ||
    progress.lastVocabDate === todayISO;
  const dailyLessonDone = isTodayTasks && progress.dailyTasks.lessonDone;
  const dailyReviewDone = isTodayTasks && progress.dailyTasks.reviewDone;

  const dailyDoneCount =
    (dailyVocabDone ? 1 : 0) +
    (dailyLessonDone ? 1 : 0) +
    (dailyReviewDone ? 1 : 0);
  const dailyProgressPercent: 0 | 33 | 67 | 100 =
    dailyDoneCount === 0
      ? 0
      : dailyDoneCount === 1
      ? 33
      : dailyDoneCount === 2
      ? 67
      : 100;

  const streakStatus: StreakStatus = useMemo(() => {
    if (progress.streakCount <= 0 || !progress.lastActiveDate) {
      return "ended";
    }
    const diff = daysBetweenISO(progress.lastActiveDate, todayISO);
    if (diff <= 0) return "active";
    if (diff === 1) return "at_risk";
    return "ended";
  }, [progress.streakCount, progress.lastActiveDate, todayISO]);

  const value: UserStoreContextValue = {
    progress,
    manifest,
    manifestLoading,
    hydrated,
    isHydrated: hydrated,
    nickname: progress.nickname,
    setNickname,
    dailyTask,
    dueSrsItems,
    dailyVocabDone,
    dailyLessonDone,
    dailyReviewDone,
    dailyProgressPercent,
    streakStatus,
    setCurrentLevel,
    setVocabStartLevel,
    savePlacementRecommendation,
    applyPlacementSkip,
    applyPlacementLevel,
    completeLesson,
    setMmAssistEnabled,
    toggleMmAssist,
    addSrsItem,
    reviewSrsItem,
    awardReviewXp,
    completeVocabDay,
    saveNote,
    removeNote,
    exportProgressJson,
    downloadProgressJson,
    importProgressJson,
    resetProgress,
    findLessonById,
  };

  return React.createElement(UserStoreContext.Provider, { value }, children);
}

export function useUserStore() {
  const ctx = useContext(UserStoreContext);
  if (!ctx) {
    throw new Error("useUserStore must be used inside UserStoreProvider");
  }
  return ctx;
}
