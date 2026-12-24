"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  Flame,
  Languages,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Unlock,
  Volume2,
  X,
} from "lucide-react";
import type { LessonData, LessonSlide, SkillType } from "@/types/lesson";
import { useUserStore } from "@/store/useUserStore";
import {
  isExerciseSlide,
  SlideRenderer,
  type ExerciseFeedback,
} from "./SlideRenderer";
import { playAudioOrSpeech, stopPlayback } from "./AudioUtils";

interface QueueEntry {
  key: string;
  slide: LessonSlide;
  isRetry: boolean;
}

const SKILL_STYLE: Record<
  SkillType,
  {
    label: string;
    accentVar: string;
    softVar: string;
    borderVar: string;
    isGradient?: boolean;
  }
> = {
  foundation: {
    label: "Foundation",
    accentVar: "var(--skill-foundation)",
    softVar: "var(--skill-foundation-soft)",
    borderVar: "var(--skill-foundation-border)",
  },
  listening: {
    label: "Listening",
    accentVar: "var(--skill-listening)",
    softVar: "var(--skill-listening-soft)",
    borderVar: "var(--skill-listening-border)",
  },
  speaking: {
    label: "Speaking",
    accentVar: "var(--skill-speaking)",
    softVar: "var(--skill-speaking-soft)",
    borderVar: "var(--skill-speaking-border)",
  },
  reading: {
    label: "Reading",
    accentVar: "var(--skill-reading)",
    softVar: "var(--skill-reading-soft)",
    borderVar: "var(--skill-reading-border)",
  },
  writing: {
    label: "Writing",
    accentVar: "var(--skill-writing)",
    softVar: "var(--skill-writing-soft)",
    borderVar: "var(--skill-writing-border)",
  },
  boss_quiz: {
    label: "Boss Quiz",
    accentVar: "var(--skill-boss-quiz)",
    softVar: "var(--skill-boss-quiz-soft)",
    borderVar: "var(--skill-boss-quiz-border)",
    isGradient: true,
  },
};

function getSlideAudioPayload(slide: LessonSlide): {
  audioUrl?: string;
  text?: string;
  rate?: number;
} {
  if ("audioUrl" in slide && slide.audioUrl) {
    return { audioUrl: slide.audioUrl };
  }
  switch (slide.type) {
    case "listening_audio":
      return {
        audioUrl: slide.audioUrl,
        text: slide.transcript.map((l) => l.en).join(". "),
        rate: slide.speechRate ?? 0.88,
      };
    case "speaking_model":
      return { audioUrl: slide.audioUrl, text: slide.targetPhrase, rate: 0.85 };
    case "speaking_shadowing":
      return {
        audioUrl: slide.audioUrl,
        text: slide.targetText,
        rate: slide.speechRate ?? 0.85,
      };
    case "speaking_roleplay":
      return { text: slide.partnerLineEn, rate: 0.9 };
    case "reading_passage":
      return { text: slide.paragraphs.map((p) => p.en).join(" "), rate: 0.9 };
    case "intro":
      return { text: slide.scenarioEn, rate: 0.92 };
    default:
      if ("audioText" in slide && slide.audioText) {
        return { text: slide.audioText, rate: 0.9 };
      }
      return {};
  }
}

export function LessonPlayer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const lessonId = searchParams.get("id") ?? "a1-u1-l1";

  const {
    findLessonById,
    progress,
    completeLesson,
    addSrsItem,
    saveNote,
    manifestLoading,
  } = useUserStore();

  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [slideQueue, setSlideQueue] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [showMm, setShowMm] = useState(progress.mmAssistEnabled);
  const [isPlaying, setIsPlaying] = useState(false);

  const [combo, setCombo] = useState(0);
  const [exerciseStates, setExerciseStates] = useState<
    Record<string, ExerciseFeedback>
  >({});
  const [firstTryResults, setFirstTryResults] = useState<Record<string, boolean>>({});
  const [canCheck, setCanCheck] = useState(false);
  const [checkSignal, setCheckSignal] = useState(0);
  const [savedNotes, setSavedNotes] = useState(false);
  const [completionRecorded, setCompletionRecorded] = useState(false);
  const [showReward, setShowReward] = useState(false);

  useEffect(() => {
    setShowMm(progress.mmAssistEnabled);
  }, [progress.mmAssistEnabled]);

  useEffect(() => {
    let active = true;
    const match = findLessonById(lessonId);
    const jsonUrl = match?.lesson.jsonPath ?? `/data/lessons/${lessonId}.json`;

    setLoading(true);
    setError(null);
    setCurrentIndex(0);
    setDirection(1);
    setCombo(0);
    setExerciseStates({});
    setFirstTryResults({});
    setCanCheck(false);
    setSavedNotes(false);
    setCompletionRecorded(false);
    setShowReward(false);
    setIsPlaying(false);
    stopPlayback();

    fetch(jsonUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`Lesson file not found (${jsonUrl})`);
        return res.json() as Promise<LessonData>;
      })
      .then((data) => {
        if (active) {
          setLesson(data);
          const initialSlides =
            data.skill === "boss_quiz"
              ? data.slides.filter(isExerciseSlide)
              : data.slides;
          setSlideQueue(
            (initialSlides.length > 0 ? initialSlides : data.slides).map(
              (slide, idx) => ({
                key: `${slide.id}-${idx}`,
                slide,
                isRetry: false,
              })
            )
          );
        }
      })
      .catch((err) => {
        if (active) {
          setLesson(null);
          setSlideQueue([]);
          setError(
            err instanceof Error
              ? err.message
              : "Could not load this lesson JSON yet."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      stopPlayback();
    };
  }, [lessonId, findLessonById, manifestLoading]);

  const totalSlides = slideQueue.length;
  const currentEntry = slideQueue[currentIndex];
  const currentSlide = currentEntry?.slide;
  const currentKey = currentEntry?.key ?? "";
  const skillStyle = SKILL_STYLE[lesson?.skill ?? "foundation"];
  const isCurrentExercise = currentSlide ? isExerciseSlide(currentSlide) : false;
  const currentExerciseState = currentKey ? exerciseStates[currentKey] : undefined;

  // Reset canCheck when advancing to a new slide
  useEffect(() => {
    setCanCheck(false);
  }, [currentKey]);

  // First-try accuracy % across unique exercise slides
  const accuracyPercent = useMemo(() => {
    if (!lesson) return 100;
    const exSlides = lesson.slides.filter(isExerciseSlide);
    if (exSlides.length === 0) return 100;
    const correctFirst = exSlides.filter((s) => firstTryResults[s.id]).length;
    return Math.round((correctFirst / exSlides.length) * 100);
  }, [lesson, firstTryResults]);

  const isBossQuiz = lesson?.skill === "boss_quiz";
  const passThreshold = lesson?.passScorePercent ?? 80;
  const bossPassed = !isBossQuiz || accuracyPercent >= passThreshold;

  const answeredCount = Object.keys(firstTryResults).length;
  const liveScorePercent = useMemo(() => {
    if (answeredCount === 0) return 100;
    const correctCount = Object.values(firstTryResults).filter(Boolean).length;
    return Math.round((correctCount / answeredCount) * 100);
  }, [answeredCount, firstTryResults]);

  const handleRestartBossQuiz = useCallback(() => {
    if (!lesson) return;
    const quizSlides = lesson.slides.filter(isExerciseSlide);
    setSlideQueue(
      (quizSlides.length > 0 ? quizSlides : lesson.slides).map((slide, idx) => ({
        key: `${slide.id}-restart-${Date.now()}-${idx}`,
        slide,
        isRetry: false,
      }))
    );
    setCurrentIndex(0);
    setDirection(1);
    setCombo(0);
    setExerciseStates({});
    setFirstTryResults({});
    setCanCheck(false);
    setCompletionRecorded(false);
    setShowReward(false);
  }, [lesson]);

  const cheatSheetBullets = useMemo(() => {
    if (!lesson) return [];
    const recapSlide = lesson.slides.find((s) => s.type === "recap");
    if (
      recapSlide &&
      recapSlide.type === "recap" &&
      recapSlide.cheatSheet.length > 0
    ) {
      return recapSlide.cheatSheet.slice(0, 3);
    }
    return [
      {
        en: `Completed ${lesson.titleEn}`,
        mm: `${lesson.titleMm} သင်ခန်းစာကို ပြီးမြောက်ပါပြီ။`,
      },
      {
        en: `First-try accuracy: ${accuracyPercent}%`,
        mm: `ပထမအကြိမ် တိကျမှု - ${accuracyPercent}%`,
      },
      {
        en: "Review mistakes daily in your SRS queue.",
        mm: "မှားခဲ့သည့်အရာများကို SRS စာရင်းတွင် နေ့စဉ်ပြန်လေ့ကျင့်ပါ။",
      },
    ];
  }, [lesson, accuracyPercent]);

  const triggerCompletion = useCallback(() => {
    if (!lesson || completionRecorded) return;
    setCompletionRecorded(true);
    setShowReward(true);
    setIsPlaying(false);

    const passed =
      lesson.skill !== "boss_quiz" ||
      accuracyPercent >= (lesson.passScorePercent ?? 80);

    if (passed) {
      completeLesson(lesson.lessonId, accuracyPercent, lesson.xpReward);
      confetti({
        particleCount: lesson.skill === "boss_quiz" ? 140 : 100,
        spread: 85,
        origin: { y: 0.56 },
        colors: ["#f59e0b", "#3b82f6", "#f97316", "#10b981", "#8b5cf6", "#f43f5e"],
      });
      if (lesson.skill === "boss_quiz") {
        window.setTimeout(() => {
          confetti({
            particleCount: 90,
            angle: 60,
            spread: 65,
            origin: { x: 0.1, y: 0.65 },
          });
          confetti({
            particleCount: 90,
            angle: 120,
            spread: 65,
            origin: { x: 0.9, y: 0.65 },
          });
        }, 280);
      }
    }
  }, [lesson, completionRecorded, completeLesson, accuracyPercent]);

  const goNext = useCallback(() => {
    if (!lesson || slideQueue.length === 0) return;
    stopPlayback();
    if (currentIndex < slideQueue.length - 1) {
      setDirection(1);
      setCurrentIndex((i) => i + 1);
    } else {
      triggerCompletion();
    }
  }, [lesson, slideQueue.length, currentIndex, triggerCompletion]);

  const goBack = useCallback(() => {
    stopPlayback();
    if (showReward) {
      setShowReward(false);
      setDirection(-1);
      return;
    }
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex((i) => i - 1);
    }
  }, [currentIndex, showReward]);

  const isPrimaryDisabled =
    !showReward &&
    isCurrentExercise &&
    !currentExerciseState?.checked &&
    !canCheck;

  const handlePrimaryAction = useCallback(() => {
    if (isPrimaryDisabled) return;
    if (showReward) {
      if (isBossQuiz && !bossPassed) {
        handleRestartBossQuiz();
        return;
      }
      if (lesson?.nextLessonId) {
        router.push(`/lesson?id=${lesson.nextLessonId}`);
      } else {
        router.push("/dashboard");
      }
      return;
    }
    if (isCurrentExercise && !currentExerciseState?.checked) {
      setCheckSignal((c) => c + 1);
    } else {
      goNext();
    }
  }, [
    isPrimaryDisabled,
    showReward,
    isBossQuiz,
    bossPassed,
    handleRestartBossQuiz,
    lesson,
    router,
    isCurrentExercise,
    currentExerciseState,
    goNext,
  ]);

  const handleReplayAudio = useCallback(() => {
    if (!currentSlide) return;
    const payload = getSlideAudioPayload(currentSlide);
    if (payload.audioUrl || payload.text) {
      playAudioOrSpeech(payload);
    }
  }, [currentSlide]);

  const handleExerciseEvaluated = useCallback(
    (isCorrect: boolean) => {
      if (!currentEntry || !currentSlide || !isExerciseSlide(currentSlide)) return;

      // Record first-try accuracy once per unique slide ID
      setFirstTryResults((prev) =>
        currentSlide.id in prev ? prev : { ...prev, [currentSlide.id]: isCorrect }
      );

      setExerciseStates((prev) => ({
        ...prev,
        [currentEntry.key]: {
          checked: true,
          isCorrect,
          messageEn: currentSlide.feedbackEn,
          messageMm: currentSlide.feedbackMm,
        },
      }));

      if (isCorrect) {
        setCombo((c) => c + 1);
        confetti({
          particleCount: 28,
          spread: 45,
          origin: { y: 0.72 },
        });
      } else {
        setCombo(0);
        // 1. Add mistake to localStorage SRS queue
        if (lesson) {
          addSrsItem({
            term: currentSlide.srsSeed?.term ?? currentSlide.promptEn,
            meaningMm: currentSlide.srsSeed?.meaningMm ?? currentSlide.feedbackMm,
            exampleEn: currentSlide.srsSeed?.exampleEn,
            lessonId: lesson.lessonId,
          });
        }
        // 2. Push a retry copy of this slide to the end of the lesson queue
        setSlideQueue((prev) => [
          ...prev,
          {
            key: `${currentSlide.id}-retry-${Date.now()}`,
            slide: currentSlide,
            isRetry: true,
          },
        ]);
      }
    },
    [currentEntry, currentSlide, lesson, addSrsItem]
  );

  const handleSaveCheatSheet = useCallback(
    (items: Array<{ en: string; mm: string }>) => {
      if (!lesson || savedNotes) return;
      items.forEach((it) => {
        saveNote({ lessonId: lesson.lessonId, en: it.en, mm: it.mm });
      });
      setSavedNotes(true);
    },
    [lesson, savedNotes, saveNote]
  );

  useEffect(() => {
    if (!isPlaying || showReward || !currentSlide || isCurrentExercise) return;
    const timer = window.setTimeout(() => {
      goNext();
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [isPlaying, showReward, currentSlide, isCurrentExercise, goNext]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goBack();
      } else if (e.key === "ArrowRight" || e.code === "Space") {
        e.preventDefault();
        handlePrimaryAction();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goBack, handlePrimaryAction]);

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-12">
        <div className="h-[440px] w-full rounded-3xl glass-card animate-pulse" />
      </div>
    );
  }

  if (error || !lesson) {
    const match = findLessonById(lessonId);
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-16">
        <div className="w-full rounded-3xl p-8 glass-card text-center">
          <span
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: "var(--skill-boss-quiz-soft)",
              color: "var(--skill-boss-quiz)",
            }}
          >
            <Trophy className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-foreground">
            Lesson content not uploaded yet
          </h1>
          <p className="mt-2 text-sm text-foreground-muted leading-relaxed">
            {error ?? `Could not find JSON for ${lessonId}.`}
          </p>
          <p className="mt-3 rounded-xl bg-surface-muted px-3 py-2 font-mono text-xs text-foreground">
            Expected path:{" "}
            {match?.lesson.jsonPath ?? `/data/lessons/${lessonId}.json`}
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-white boss-gradient-bg"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Roadmap</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8">
      {/* TOP BAR */}
      <div className="flex flex-col gap-3 rounded-3xl p-4 glass-card">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold glass-pill text-foreground-muted transition-colors hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
            <span>Exit</span>
          </Link>

          <div className="flex items-center gap-2">
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{
                background: skillStyle.isGradient
                  ? "var(--skill-boss-quiz-gradient)"
                  : skillStyle.softVar,
                color: skillStyle.isGradient ? "#fff" : skillStyle.accentVar,
                border: skillStyle.isGradient
                  ? "none"
                  : `1px solid ${skillStyle.borderVar}`,
              }}
            >
              {skillStyle.label}
            </span>
            {isBossQuiz && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  liveScorePercent >= passThreshold
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {answeredCount > 0 ? `${liveScorePercent}%` : "Ready"} / Pass {passThreshold}%
                </span>
              </span>
            )}
            {currentEntry?.isRetry && !showReward && (
              <span className="rounded-full bg-orange-500/15 px-2.5 py-1 text-[11px] font-bold text-orange-600 dark:text-orange-300">
                Retry
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <AnimatePresence>
              {combo > 0 && (
                <motion.span
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold"
                  style={{
                    backgroundColor: "var(--skill-speaking-soft)",
                    border: "1px solid var(--skill-speaking-border)",
                    color: "var(--skill-speaking)",
                  }}
                >
                  <Flame className="h-3.5 w-3.5 fill-current" />
                  <span>{combo} in a row</span>
                </motion.span>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => setShowMm((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all ${
                showMm
                  ? "boss-gradient-bg text-white"
                  : "glass-pill text-foreground-muted"
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{showMm ? "EN + MM" : "EN Only"}</span>
            </button>
          </div>
        </div>

        {/* Segmented Animated Progress Bar */}
        <div className="flex items-center gap-1.5">
          {slideQueue.map((entry, idx) => {
            const done = showReward || idx < currentIndex;
            const active = !showReward && idx === currentIndex;
            return (
              <div
                key={entry.key}
                className="relative h-2 flex-1 overflow-hidden rounded-full bg-surface-muted"
              >
                <motion.div
                  initial={false}
                  animate={{
                    width: done ? "100%" : active ? "55%" : "0%",
                  }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="h-full rounded-full"
                  style={{
                    background: entry.isRetry
                      ? "#f97316"
                      : skillStyle.isGradient
                      ? "var(--skill-boss-quiz-gradient)"
                      : skillStyle.accentVar,
                  }}
                />
              </div>
            );
          })}
          <span className="ml-1 shrink-0 text-[11px] font-bold text-foreground-muted">
            {showReward ? totalSlides : currentIndex + 1}/{totalSlides}
          </span>
        </div>
      </div>

      {/* STAGE AREA */}
      <div className="relative mt-5 flex-1 overflow-hidden rounded-3xl p-6 glass-card sm:p-9 min-h-[420px] flex flex-col justify-center">
        <AnimatePresence mode="wait" custom={direction}>
          {showReward ? (
            <motion.div
              key="reward-screen"
              initial={{ opacity: 0, x: 42 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -42 }}
              transition={{ duration: 0.32, ease: "easeOut" }}
              className="space-y-6"
            >
              <div className="text-center">
                <motion.span
                  initial={{ scale: 0.4, rotate: -18 }}
                  animate={{ scale: [0.4, 1.18, 1], rotate: [-18, 8, 0] }}
                  transition={{ type: "spring", stiffness: 280, damping: 16 }}
                  className={`mx-auto inline-flex h-20 w-20 items-center justify-center rounded-3xl text-white shadow-xl ${
                    bossPassed ? "boss-gradient-bg" : "bg-orange-500"
                  }`}
                >
                  <Trophy className="h-10 w-10" />
                </motion.span>
                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground">
                  {isBossQuiz
                    ? bossPassed
                      ? "Boss Quiz Passed! Next Unit Unlocked"
                      : `Score ${accuracyPercent}% — Need ${passThreshold}% to Unlock`
                    : "Lesson Complete!"}
                </h2>
                {isBossQuiz && bossPassed && (
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <Unlock className="h-3.5 w-3.5" />
                    <span>Next Unit Unlocked</span>
                  </div>
                )}
                {showMm && (
                  <p className="mt-1.5 text-base text-foreground-muted text-mm">
                    {isBossQuiz
                      ? bossPassed
                        ? "အခန်းဆုံး စစ်ဆေးမှု အောင်မြင်ပါပြီ! နောက်အခန်း ဖွင့်လှစ်ပြီးပါပြီ။"
                        : `${passThreshold}% ပြည့်မီရန် ထပ်မံကြိုးစားကြည့်ပါ။`
                      : "သင်ခန်းစာ ပြီးမြောက်ပါပြီ။ ဂုဏ်ယူပါတယ်!"}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-border p-4 text-center glass-pill">
                  <div className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
                    Accuracy
                  </div>
                  <div className="mt-1 text-3xl font-extrabold text-emerald-500">
                    {accuracyPercent}%
                  </div>
                </div>
                <div className="rounded-2xl border border-border p-4 text-center glass-pill">
                  <div className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
                    XP Earned
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-3xl font-extrabold text-skill-foundation">
                    <Sparkles className="h-6 w-6" />+{lesson.xpReward}
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-border p-5 glass-pill">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold uppercase tracking-wider text-foreground">
                    3-Bullet Cheat Sheet
                  </h3>
                  <button
                    type="button"
                    disabled={savedNotes}
                    onClick={() => handleSaveCheatSheet(cheatSheetBullets)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors glass-card disabled:opacity-65"
                  >
                    {savedNotes ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Saved to Notes</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5 text-skill-foundation" />
                        <span>Save to Notes</span>
                      </>
                    )}
                  </button>
                </div>
                <ul className="mt-3 space-y-2.5">
                  {cheatSheetBullets.map((item, idx) => (
                    <li
                      key={idx}
                      className="rounded-2xl bg-surface-elevated p-3 text-sm"
                    >
                      <p className="font-bold text-foreground">{item.en}</p>
                      {showMm && (
                        <p className="mt-0.5 text-xs text-foreground-muted text-mm">
                          {item.mm}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ) : (
            currentSlide && (
              <motion.div
                key={currentKey}
                initial={{ opacity: 0, x: direction > 0 ? 48 : -48 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction > 0 ? -48 : 48 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
              >
                <SlideRenderer
                  slide={currentSlide}
                  lessonId={lesson.lessonId}
                  level={lesson.level}
                  showMm={showMm}
                  accentVar={skillStyle.accentVar}
                  softVar={skillStyle.softVar}
                  borderVar={skillStyle.borderVar}
                  exerciseState={currentExerciseState}
                  checkSignal={checkSignal}
                  willRetry={true}
                  onCanCheckChange={setCanCheck}
                  onExerciseEvaluated={handleExerciseEvaluated}
                  onSaveCheatSheet={handleSaveCheatSheet}
                  savedNoteDone={savedNotes}
                />
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>

      {/* BOTTOM CONTROL BAR */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl p-4 glass-card">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goBack}
            disabled={currentIndex === 0 && !showReward}
            className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold glass-pill text-foreground transition-opacity disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            title="Play / Pause auto-advance"
            className="flex h-10 w-10 items-center justify-center rounded-2xl glass-pill text-foreground transition-colors hover:bg-surface-muted"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={handleReplayAudio}
            title="Replay Audio"
            className="flex h-10 w-10 items-center justify-center rounded-2xl glass-pill text-foreground transition-colors hover:bg-surface-muted"
          >
            <Volume2 className="h-4 w-4" />
          </button>

          <span className="hidden text-[11px] font-medium text-foreground-muted md:inline">
            ← / → / Space
          </span>
        </div>

        <button
          type="button"
          disabled={isPrimaryDisabled}
          onClick={handlePrimaryAction}
          className="inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
          style={{
            background: skillStyle.isGradient
              ? "var(--skill-boss-quiz-gradient)"
              : skillStyle.accentVar,
          }}
        >
          <span>
            {showReward
              ? isBossQuiz && !bossPassed
                ? "Retry Boss Quiz"
                : lesson.nextLessonId
                ? isBossQuiz
                  ? "Start Next Unit"
                  : "Next Lesson"
                : "Back to Dashboard"
              : isCurrentExercise && !currentExerciseState?.checked
              ? "Check Answer"
              : currentIndex === totalSlides - 1
              ? "Finish Lesson"
              : "Continue"}
          </span>
          {showReward && !lesson.nextLessonId ? (
            <RotateCcw className="h-4 w-4" />
          ) : (
            <ArrowRight className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
