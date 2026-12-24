"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  Check,
  CheckCircle2,
  Languages,
  Sparkles,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import type { CEFRLevel } from "@/types/lesson";
import type { DailyVocabPack, DailyVocabWord } from "@/types/vocab";
import { CEFR_ORDER } from "@/lib/placementScoring";
import { loadVocabPack, resolveVocabTarget } from "@/lib/vocabLoader";
import { useUserStore } from "@/store/useUserStore";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

type Phase = "deck" | "recall" | "complete";

interface McqRecallQuestion {
  kind: "mcq";
  id: string;
  target: DailyVocabWord;
  options: DailyVocabWord[];
}

interface MatchPairsRecallQuestion {
  kind: "match_pairs";
  id: string;
  pairs: DailyVocabWord[];
}

type RecallQuestion = MatchPairsRecallQuestion | McqRecallQuestion;

function buildRecallQuestions(words: DailyVocabWord[]): RecallQuestion[] {
  if (words.length === 0) return [];
  const questions: RecallQuestion[] = [];

  // Q1: Match Pairs using up to 4 words
  const matchSet = words.slice(0, Math.min(4, words.length));
  questions.push({
    kind: "match_pairs",
    id: "recall-q1-match",
    pairs: matchSet,
  });

  // Q2-Q4: 3 dynamic MCQ questions covering remaining/distinct words
  const mcqTargets =
    words.length >= 7
      ? [words[4], words[5], words[6]]
      : [
          words[Math.min(1, words.length - 1)],
          words[Math.min(2, words.length - 1)],
          words[Math.min(3, words.length - 1)],
        ];

  mcqTargets.forEach((target, idx) => {
    const distractors = words
      .filter((w) => w.id !== target.id)
      .slice(0, 3);
    const options = [target, ...distractors].sort((a, b) =>
      a.mmMeaning.localeCompare(b.mmMeaning)
    );
    questions.push({
      kind: "mcq",
      id: `recall-q${idx + 2}-mcq`,
      target,
      options,
    });
  });

  return questions;
}

export function VocabPlayerView() {
  const searchParams = useSearchParams();
  const {
    progress,
    hydrated,
    addSrsItem,
    completeVocabDay,
    setVocabStartLevel,
  } = useUserStore();

  const activeStartLevel: CEFRLevel = hydrated ? progress.vocabStartLevel : "A1";
  const recommendedLevel: CEFRLevel | null = hydrated ? progress.recommendedLevel : null;
  const rawDayParam = searchParams.get("day");
  const parsedParam = rawDayParam ? Number.parseInt(rawDayParam, 10) : NaN;
  const targetUserDay =
    !Number.isNaN(parsedParam) && parsedParam >= 1 && parsedParam <= 300
      ? parsedParam
      : hydrated
      ? progress.vocabDayCount
      : 1;

  const resolvedTarget = useMemo(
    () => resolveVocabTarget(activeStartLevel, targetUserDay),
    [activeStartLevel, targetUserDay]
  );

  const [pack, setPack] = useState<DailyVocabPack | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>("deck");
  const [cardIndex, setCardIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [showMm, setShowMm] = useState(progress.mmAssistEnabled);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  // Phase 2 Recall Quiz State
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [mcqPickedId, setMcqPickedId] = useState<string | null>(null);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<{ l: string; r: string } | null>(
    null
  );
  const [matchMistakes, setMatchMistakes] = useState(0);

  useEffect(() => {
    setShowMm(progress.mmAssistEnabled);
  }, [progress.mmAssistEnabled]);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);
    setPhase("deck");
    setCardIndex(0);
    setQuizIndex(0);
    setQuizCorrectCount(0);
    setMcqPickedId(null);
    setSelectedLeftId(null);
    setMatchedPairIds([]);
    setMatchMistakes(0);

    loadVocabPack(activeStartLevel, targetUserDay)
      .then(({ pack: loadedPack }) => {
        if (!active) return;
        setPack(loadedPack);
      })
      .catch((err) => {
        if (active) {
          setPack(null);
          setError(
            err instanceof Error ? err.message : "Could not load Daily Vocab."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStartLevel, targetUserDay]);

  const recallQuestions = useMemo(
    () => (pack ? buildRecallQuestions(pack.words) : []),
    [pack]
  );

  const currentWord = pack?.words[cardIndex];
  const currentQuestion = recallQuestions[quizIndex];

  const isSavedInSrs = (word: DailyVocabWord) =>
    Boolean(savedIds[word.id]) ||
    progress.srsQueue.some(
      (item) => item.term.trim().toLowerCase() === word.word.trim().toLowerCase()
    );

  const handleSaveSrs = (word: DailyVocabWord) => {
    addSrsItem({
      term: word.word,
      meaningMm: word.mmMeaning,
      exampleEn: word.exampleEn,
      lessonId: `vocab-${resolvedTarget.packId}`,
    });
    setSavedIds((prev) => ({ ...prev, [word.id]: true }));
  };

  const handleNextCard = () => {
    if (!pack) return;
    if (cardIndex < pack.words.length - 1) {
      setDirection(1);
      setCardIndex((i) => i + 1);
    } else {
      setPhase("recall");
      setQuizIndex(0);
    }
  };

  const handlePrevCard = () => {
    if (cardIndex > 0) {
      setDirection(-1);
      setCardIndex((i) => i - 1);
    }
  };

  const handleCardDragEnd = (
    _e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -70) {
      handleNextCard();
    } else if (info.offset.x > 70) {
      handlePrevCard();
    }
  };

  const finishVocabDay = (finalCorrect: number) => {
    if (!pack) return;
    setQuizCorrectCount(finalCorrect);
    setPhase("complete");
    completeVocabDay(resolvedTarget.userDayCount, 30, resolvedTarget.packId);
    confetti({
      particleCount: 110,
      spread: 82,
      origin: { y: 0.56 },
      colors: ["#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#f43f5e"],
    });
  };

  const advanceRecall = (wasCorrect: boolean) => {
    const nextCorrect = quizCorrectCount + (wasCorrect ? 1 : 0);
    if (quizIndex < recallQuestions.length - 1) {
      setQuizCorrectCount(nextCorrect);
      setQuizIndex((q) => q + 1);
      setMcqPickedId(null);
      setSelectedLeftId(null);
      setMatchedPairIds([]);
      setMatchMistakes(0);
    } else {
      finishVocabDay(nextCorrect);
    }
  };

  const handleMatchRightPick = (rightWord: DailyVocabWord) => {
    if (
      !selectedLeftId ||
      !currentQuestion ||
      currentQuestion.kind !== "match_pairs" ||
      matchedPairIds.includes(rightWord.id)
    ) {
      return;
    }

    if (selectedLeftId === rightWord.id) {
      const nextMatched = [...matchedPairIds, rightWord.id];
      setMatchedPairIds(nextMatched);
      setSelectedLeftId(null);
      if (nextMatched.length === currentQuestion.pairs.length) {
        window.setTimeout(() => advanceRecall(matchMistakes === 0), 420);
      }
    } else {
      setMatchMistakes((m) => m + 1);
      setWrongPair({ l: selectedLeftId, r: rightWord.id });
      window.setTimeout(() => {
        setWrongPair(null);
        setSelectedLeftId(null);
      }, 380);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-12">
        <div className="h-[420px] w-full rounded-3xl glass-card animate-pulse" />
      </div>
    );
  }

  if (error || !pack) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-14">
        <div className="w-full rounded-3xl p-8 glass-card text-center">
          <span
            className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: "var(--skill-foundation-soft)",
              color: "var(--skill-foundation)",
            }}
          >
            <BookOpen className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-foreground">
            {resolvedTarget.displayBadge} Coming Soon
          </h1>
          <p className="mt-2 text-sm text-foreground-muted">{error}</p>
          <p className="mt-3 rounded-xl bg-surface-muted px-3 py-2 font-mono text-xs text-foreground">
            {resolvedTarget.displayBadge} · {resolvedTarget.jsonPath}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <label htmlFor="vocab-err-level" className="text-xs font-bold text-foreground-muted">
              Change Vocab Level:
            </label>
            <select
              id="vocab-err-level"
              value={activeStartLevel}
              onChange={(e) => setVocabStartLevel(e.target.value as CEFRLevel)}
              className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-bold text-foreground"
            >
              {CEFR_ORDER.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                  {recommendedLevel === lvl ? " (Recommended)" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setVocabStartLevel("A1")}
              className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-white boss-gradient-bg"
            >
              <span>Try A1 Day 1 Pack</span>
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold glass-pill text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const rightShuffledPairs =
    currentQuestion?.kind === "match_pairs"
      ? [...currentQuestion.pairs].sort((a, b) =>
          a.mmMeaning.localeCompare(b.mmMeaning)
        )
      : [];

  const recallAccuracy =
    recallQuestions.length > 0
      ? Math.round((quizCorrectCount / recallQuestions.length) * 100)
      : 100;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 rounded-3xl p-4 glass-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold glass-pill text-foreground-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
            <span>Exit</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-3 py-1 text-xs font-extrabold"
              style={{
                backgroundColor: "var(--skill-foundation-soft)",
                color: "var(--skill-foundation)",
                border: "1px solid var(--skill-foundation-border)",
              }}
            >
              Day {resolvedTarget.userDayCount} • {resolvedTarget.effectiveLevel} Vocab
            </span>
            <select
              aria-label="Change Vocab Level"
              value={activeStartLevel}
              onChange={(e) => setVocabStartLevel(e.target.value as CEFRLevel)}
              className="rounded-full border border-border bg-surface/80 px-2.5 py-1 text-xs font-bold text-foreground focus:border-brand-accent focus:outline-none"
            >
              {CEFR_ORDER.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl} Vocab{recommendedLevel === lvl ? " · Recommended" : ""}
                </option>
              ))}
            </select>
            <span className="rounded-full px-3 py-1 text-xs font-bold glass-pill text-foreground-muted">
              {phase === "deck"
                ? `Deck ${cardIndex + 1}/${pack.words.length}`
                : phase === "recall"
                ? `Recall ${quizIndex + 1}/${recallQuestions.length}`
                : "Completed"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowMm((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
              showMm
                ? "boss-gradient-bg text-white"
                : "glass-pill text-foreground-muted"
            }`}
          >
            <Languages className="h-3.5 w-3.5" />
            <span>{showMm ? "EN + MM" : "EN Only"}</span>
          </button>
        </div>

        {/* Phase Progress Bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
          <motion.div
            initial={false}
            animate={{
              width:
                phase === "complete"
                  ? "100%"
                  : phase === "deck"
                  ? `${((cardIndex + 1) / pack.words.length) * 60}%`
                  : `${60 + ((quizIndex + 1) / recallQuestions.length) * 40}%`,
            }}
            transition={{ duration: 0.3 }}
            className="h-full rounded-full boss-gradient-bg"
          />
        </div>
      </div>

      {/* Main Stage */}
      <div className="mt-6 flex-1">
        <AnimatePresence mode="wait">
          {/* PHASE 1: ANIMATED SWIPEABLE CARD DECK */}
          {phase === "deck" && currentWord && (
            <motion.div
              key={currentWord.id}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.22}
              onDragEnd={handleCardDragEnd}
              initial={{ opacity: 0, x: direction > 0 ? 52 : -52, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction > 0 ? -52 : 52, scale: 0.98 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="cursor-grab active:cursor-grabbing rounded-3xl border p-6 glass-card sm:p-9"
              style={{ borderColor: "var(--skill-foundation-border)" }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
                    {pack.themeEn}
                  </span>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                    <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                      {currentWord.word}
                    </h1>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                      style={{
                        backgroundColor: "var(--skill-foundation-soft)",
                        color: "var(--skill-foundation)",
                      }}
                    >
                      {currentWord.partOfSpeech}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-foreground-muted">
                    {currentWord.phonetic}
                  </p>
                </div>

                {/* Save to SRS Bookmark */}
                <button
                  type="button"
                  disabled={isSavedInSrs(currentWord)}
                  onClick={() => handleSaveSrs(currentWord)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold glass-pill text-foreground transition-colors hover:bg-surface-muted disabled:opacity-70"
                >
                  {isSavedInSrs(currentWord) ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-3.5 w-3.5 text-skill-foundation" />
                      <span>Save to SRS</span>
                    </>
                  )}
                </button>
              </div>

              {/* Audio Controls (0.85x and 1x) */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    playAudioOrSpeech({ text: currentWord.word, rate: 1 })
                  }
                  className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: "var(--skill-foundation)" }}
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Pronounce (1x)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    playAudioOrSpeech({ text: currentWord.word, rate: 0.85 })
                  }
                  className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold glass-pill text-foreground"
                >
                  <Volume2 className="h-4 w-4 text-skill-foundation" />
                  <span>Slow (0.85x)</span>
                </button>
              </div>

              {/* Burmese Meaning */}
              {showMm && (
                <div
                  className="mt-6 rounded-2xl border p-4"
                  style={{
                    backgroundColor: "var(--skill-foundation-soft)",
                    borderColor: "var(--skill-foundation-border)",
                  }}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-skill-foundation">
                    Burmese Meaning
                  </span>
                  <p className="mt-1 text-2xl font-extrabold text-foreground text-mm">
                    {currentWord.mmMeaning}
                  </p>
                </div>
              )}

              {/* Example Sentence */}
              <div className="mt-4 rounded-2xl border border-border p-4 glass-pill">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-foreground-muted">
                      Example
                    </span>
                    <p className="mt-1 text-base font-bold text-foreground">
                      {currentWord.exampleEn}
                    </p>
                    {showMm && (
                      <p className="mt-1 text-sm text-foreground-muted text-mm">
                        {currentWord.exampleMm}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playAudioOrSpeech({ text: currentWord.exampleEn, rate: 0.9 })
                    }
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl glass-card"
                    aria-label="Play example sentence"
                  >
                    <Volume2 className="h-4 w-4 text-skill-foundation" />
                  </button>
                </div>

                {showMm && currentWord.usageTipMm && (
                  <p className="mt-3 border-t border-border pt-2.5 text-xs text-foreground-muted text-mm">
                    💡 {currentWord.usageTipMm}
                  </p>
                )}
              </div>

              <p className="mt-4 text-center text-[11px] font-medium text-foreground-muted">
                Swipe card left/right or use the buttons below
              </p>
            </motion.div>
          )}

          {/* PHASE 2: QUICK RECALL CHECK (4 QUESTIONS) */}
          {phase === "recall" && currentQuestion && (
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.26 }}
              className="rounded-3xl p-6 glass-card sm:p-8"
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "var(--skill-writing-soft)",
                  color: "var(--skill-writing)",
                }}
              >
                <Zap className="h-3.5 w-3.5" />
                Quick Recall Check · Question {quizIndex + 1} of{" "}
                {recallQuestions.length}
              </span>

              {currentQuestion.kind === "match_pairs" ? (
                <div className="mt-4">
                  <h2 className="text-xl font-extrabold text-foreground">
                    Match the 4 words you just learned
                  </h2>
                  <p className="mt-1 text-xs text-foreground-muted text-mm">
                    အင်္ဂလိပ်စကားလုံးနှင့် မြန်မာအဓိပ္ပာယ်ကို တွဲပါ။
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="space-y-2.5">
                      {currentQuestion.pairs.map((w) => {
                        const matched = matchedPairIds.includes(w.id);
                        const active = selectedLeftId === w.id;
                        const shaking = wrongPair?.l === w.id;
                        return (
                          <motion.button
                            key={w.id}
                            type="button"
                            disabled={matched}
                            animate={
                              shaking ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }
                            }
                            onClick={() => {
                              setSelectedLeftId(w.id);
                              playAudioOrSpeech({ text: w.word, rate: 0.9 });
                            }}
                            className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left text-sm font-bold ${
                              matched
                                ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200"
                                : shaking
                                ? "border-orange-500 bg-orange-500/12"
                                : active
                                ? "border-skill-writing bg-skill-writing/12 text-foreground"
                                : "glass-pill text-foreground"
                            }`}
                          >
                            <span>{w.word}</span>
                            {matched && (
                              <Check className="h-4 w-4 text-emerald-500" />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>

                    <div className="space-y-2.5">
                      {rightShuffledPairs.map((w) => {
                        const matched = matchedPairIds.includes(w.id);
                        const shaking = wrongPair?.r === w.id;
                        return (
                          <motion.button
                            key={w.id}
                            type="button"
                            disabled={matched || !selectedLeftId}
                            animate={
                              shaking ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }
                            }
                            onClick={() => handleMatchRightPick(w)}
                            className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left text-sm font-semibold text-mm !leading-normal ${
                              matched
                                ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200"
                                : shaking
                                ? "border-orange-500 bg-orange-500/12"
                                : "glass-pill text-foreground"
                            }`}
                          >
                            <span>{w.mmMeaning}</span>
                            {matched && (
                              <Check className="h-4 w-4 text-emerald-500" />
                            )}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-2xl font-extrabold text-foreground">
                      What does &ldquo;{currentQuestion.target.word}&rdquo; mean?
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        playAudioOrSpeech({
                          text: currentQuestion.target.word,
                          rate: 0.88,
                        })
                      }
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl glass-pill"
                    >
                      <Volume2 className="h-4 w-4 text-skill-writing" />
                    </button>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {currentQuestion.options.map((opt) => {
                      const isRight = opt.id === currentQuestion.target.id;
                      const isPicked = mcqPickedId === opt.id;
                      const showRight = mcqPickedId !== null && isRight;
                      const showWrong =
                        mcqPickedId !== null && isPicked && !isRight;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={mcqPickedId !== null}
                          onClick={() => setMcqPickedId(opt.id)}
                          className={`rounded-2xl border p-4 text-left text-sm font-bold text-mm !leading-normal transition-all ${
                            showRight
                              ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"
                              : showWrong
                              ? "border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-200"
                              : "glass-pill text-foreground hover:-translate-y-0.5"
                          }`}
                        >
                          {opt.mmMeaning}
                        </button>
                      );
                    })}
                  </div>

                  {mcqPickedId && (
                    <div className="mt-5 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          advanceRecall(mcqPickedId === currentQuestion.target.id)
                        }
                        className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-white boss-gradient-bg"
                      >
                        <span>
                          {quizIndex === recallQuestions.length - 1
                            ? "Finish Daily Vocab"
                            : "Next Question"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* PHASE 3: COMPLETION REWARD */}
          {phase === "complete" && (
            <motion.div
              key="vocab-complete"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl p-8 glass-card text-center sm:p-10"
            >
              <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-3xl boss-gradient-bg text-white shadow-lg">
                <Trophy className="h-8 w-8" />
              </span>
              <h2 className="mt-4 text-3xl font-extrabold text-foreground">
                Day {resolvedTarget.userDayCount} • {resolvedTarget.effectiveLevel} Vocab Complete!
              </h2>
              <p className="mt-1 text-sm text-foreground-muted text-mm">
                စကားလုံး {pack.words.length} လုံးကို အောင်မြင်စွာ လေ့ကျင့်ပြီးပါပြီ!
              </p>

              <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3">
                <div className="rounded-2xl p-4 glass-pill">
                  <div className="text-[11px] font-bold uppercase text-foreground-muted">
                    XP Earned
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 text-2xl font-extrabold text-skill-foundation">
                    <Sparkles className="h-5 w-5" />
                    +30
                  </div>
                </div>
                <div className="rounded-2xl p-4 glass-pill">
                  <div className="text-[11px] font-bold uppercase text-foreground-muted">
                    Recall Score
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 text-2xl font-extrabold text-emerald-500">
                    <CheckCircle2 className="h-5 w-5" />
                    {recallAccuracy}%
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white boss-gradient-bg shadow-sm"
                >
                  <span>Back to Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Deck Navigation (Phase 1 only) */}
      {phase === "deck" && (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-3xl p-4 glass-card">
          <button
            type="button"
            disabled={cardIndex === 0}
            onClick={handlePrevCard}
            className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold glass-pill text-foreground disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={handleNextCard}
            className="inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold text-white boss-gradient-bg shadow-sm"
          >
            <span>
              {cardIndex === pack.words.length - 1
                ? "Start Quick Recall (4 Qs)"
                : "Next Word"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
