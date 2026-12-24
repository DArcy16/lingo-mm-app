"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Flame,
  Layers,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trophy,
  Volume2,
  Zap,
} from "lucide-react";
import type { SrsItem } from "@/types/lesson";
import { useApp } from "@/context/AppContext";
import { useUserStore } from "@/store/useUserStore";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

type ReviewMode = "flashcard" | "quick_quiz";

const FALLBACK_DISTRACTORS = [
  "မင်္ဂလာနံနက်ခင်းပါ",
  "ကျေးဇူးတင်ပါတယ်",
  "တွေ့ရတာ ဝမ်းသာပါတယ်",
  "လက်ဖက်ရည် တစ်ခွက်ပေးပါ",
  "ဘယ်လောက်ကျလဲ",
  "တစ်ဆိတ်လောက် ကူညီပါဦး",
  "နေကောင်းလား",
  "နောက်မှ တွေ့မယ်",
];

const STARTER_WORDS = [
  {
    term: "Nice to meet you",
    meaningMm: "တွေ့ရတာ ဝမ်းသာပါတယ်",
    exampleEn: "Hello! I am Min. Nice to meet you.",
    lessonId: "a1-u1-l1",
  },
  {
    term: "Excuse me",
    meaningMm: "တစ်ဆိတ်လောက် / ခွင့်ပြုပါ",
    exampleEn: "Excuse me, where is the bus stop?",
    lessonId: "a1-u1-l1",
  },
  {
    term: "How much is this?",
    meaningMm: "ဒါ ဘယ်လောက်လဲ",
    exampleEn: "Excuse me, how much is this cup of tea?",
    lessonId: "a1-u5-l1",
  },
  {
    term: "I usually wake up early",
    meaningMm: "ကျွန်တော် ပုံမှန် စောစောထလေ့ရှိတယ်",
    exampleEn: "I usually wake up early at 6 a.m.",
    lessonId: "a1-u3-l1",
  },
  {
    term: "Could you repeat that?",
    meaningMm: "အဲဒါကို ထပ်ပြောပေးနိုင်မလား",
    exampleEn: "Sorry, could you repeat that slowly?",
    lessonId: "a1-u1-l2",
  },
];

function getNextEasyLabel(intervalDays: SrsItem["intervalDays"]): string {
  if (intervalDays === 1) return "3d";
  if (intervalDays === 3) return "7d";
  return "Mastered";
}

export function ReviewSessionView() {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const {
    progress,
    dueSrsItems,
    hydrated,
    reviewSrsItem,
    awardReviewXp,
    addSrsItem,
  } = useUserStore();

  const [mode, setMode] = useState<ReviewMode>("flashcard");
  const [sessionItems, setSessionItems] = useState<SrsItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [easyCount, setEasyCount] = useState(0);
  const [hardCount, setHardCount] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);

  const nonMasteredItems = useMemo(
    () => progress.srsQueue.filter((item) => !item.mastered),
    [progress.srsQueue]
  );
  const masteredCount = progress.srsQueue.length - nonMasteredItems.length;

  const activeQueue = sessionItems ?? dueSrsItems;
  const currentCard = activeQueue[index];

  // Build 4 quick-quiz choices for the current card
  const quizChoices = useMemo(() => {
    if (!currentCard) return [];
    const pool = progress.srsQueue
      .filter((i) => i.id !== currentCard.id)
      .map((i) => i.meaningMm);
    const distractors: string[] = [];
    for (const candidate of [...pool, ...FALLBACK_DISTRACTORS]) {
      if (
        candidate !== currentCard.meaningMm &&
        !distractors.includes(candidate)
      ) {
        distractors.push(candidate);
      }
      if (distractors.length === 3) break;
    }
    return [currentCard.meaningMm, ...distractors].sort((a, b) =>
      a.localeCompare(b)
    );
  }, [currentCard, progress.srsQueue]);

  const startSessionWith = (items: SrsItem[]) => {
    if (items.length === 0) return;
    setSessionItems(items.slice(0, 10));
    setIndex(0);
    setFlipped(false);
    setQuizPicked(null);
    setEasyCount(0);
    setHardCount(0);
    setEarnedXp(0);
    setSessionDone(false);
  };

  const handleLoadStarters = () => {
    STARTER_WORDS.forEach((w) => addSrsItem(w));
  };

  const handleRate = (remembered: boolean) => {
    if (!currentCard) return;

    // Lock the active queue snapshot on first rating if not yet locked
    const queueSnapshot = sessionItems ?? dueSrsItems;
    if (!sessionItems) {
      setSessionItems(queueSnapshot);
    }

    reviewSrsItem(currentCard.id, remembered);

    const cardXp = remembered ? 5 : 2;
    const nextEasy = easyCount + (remembered ? 1 : 0);
    const nextHard = hardCount + (remembered ? 0 : 1);
    setEasyCount(nextEasy);
    setHardCount(nextHard);

    if (index < queueSnapshot.length - 1) {
      setEarnedXp((prev) => prev + cardXp);
      setIndex((i) => i + 1);
      setFlipped(false);
      setQuizPicked(null);
    } else {
      const totalXp = earnedXp + cardXp + 15; // +15 Daily Review completion bonus
      setEarnedXp(totalXp);
      awardReviewXp(totalXp);
      setSessionDone(true);
      confetti({
        particleCount: 95,
        spread: 75,
        origin: { y: 0.58 },
        colors: ["#10b981", "#f59e0b", "#3b82f6", "#8b5cf6", "#f43f5e"],
      });
    }
  };

  const hasActiveCards = !sessionDone && activeQueue.length > 0 && Boolean(currentCard);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Due Today Summary */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: "var(--skill-reading-soft)",
              color: "var(--skill-reading)",
            }}
          >
            <Brain className="h-3.5 w-3.5" />
            {isMyanmar ? "SRS နေ့စဉ်ပြန်လေ့ကျင့်ခြင်း" : "Spaced Repetition Review"}
          </span>
          <h1
            className={`mt-2.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl ${
              isMyanmar ? "text-mm" : ""
            }`}
          >
            {isMyanmar ? "နေ့စဉ် ပြန်လေ့ကျင့်ရန်" : "Daily Review"}
          </h1>
          <p
            className={`mt-1 text-sm text-foreground-muted ${
              isMyanmar ? "text-mm" : ""
            }`}
          >
            {isMyanmar
              ? "သိမ်းဆည်းထားသော ဝေါဟာရနှင့် အမှားများကို 1d → 3d → 7d → Mastered စနစ်ဖြင့် ပြန်လေ့ကျင့်ပါ။"
              : "Strengthen saved words and mistakes with 1d → 3d → 7d → Mastered intervals."}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex w-fit items-center gap-1 rounded-full p-1 glass-pill">
          <button
            type="button"
            onClick={() => {
              setMode("flashcard");
              setFlipped(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
              mode === "flashcard"
                ? "boss-gradient-bg text-white"
                : "text-foreground-muted hover:text-foreground"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Flashcards</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("quick_quiz");
              setQuizPicked(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
              mode === "quick_quiz"
                ? "boss-gradient-bg text-white"
                : "text-foreground-muted hover:text-foreground"
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Quick Quiz</span>
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="rounded-2xl p-4 glass-card text-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
            {isMyanmar ? "ယနေ့ကျသင့်" : "Due Today"}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-skill-boss-quiz">
            {hydrated ? dueSrsItems.length : 0}
          </div>
        </div>
        <div className="rounded-2xl p-4 glass-card text-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
            {isMyanmar ? "သိမ်းဆည်းထား" : "Saved Queue"}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-foreground">
            {hydrated ? progress.srsQueue.length : 0}
          </div>
        </div>
        <div className="rounded-2xl p-4 glass-card text-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
            {isMyanmar ? "ကျွမ်းကျင်ပြီး" : "Mastered"}
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-500">
            {hydrated ? masteredCount : 0}
          </div>
        </div>
      </div>

      {/* Main Interactive Stage */}
      <div className="mt-6 flex-1">
        {sessionDone ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl p-8 glass-card text-center sm:p-10"
          >
            <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-3xl boss-gradient-bg text-white shadow-lg">
              <Trophy className="h-8 w-8" />
            </span>
            <h2 className="mt-4 text-3xl font-extrabold text-foreground">
              {isMyanmar ? "နေ့စဉ်ပြန်လေ့ကျင့်မှု ပြီးပါပြီ!" : "Daily Review Complete!"}
            </h2>
            <p
              className={`mt-2 text-sm text-foreground-muted ${
                isMyanmar ? "text-mm" : ""
              }`}
            >
              {isMyanmar
                ? "သင်၏ မှတ်ဉာဏ်အချိန်ဇယားနှင့် နေ့စဉ် XP ကို အပ်ဒိတ်လုပ်ပြီးပါပြီ။"
                : "Your review intervals and Daily Task XP have been saved to localStorage."}
            </p>

            <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3">
              <div className="rounded-2xl p-3.5 glass-pill">
                <div className="text-[11px] font-bold uppercase text-foreground-muted">
                  XP Earned
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-xl font-extrabold text-skill-foundation">
                  <Sparkles className="h-4 w-4" />+{earnedXp}
                </div>
              </div>
              <div className="rounded-2xl p-3.5 glass-pill">
                <div className="text-[11px] font-bold uppercase text-foreground-muted">
                  Easy
                </div>
                <div className="mt-1 text-xl font-extrabold text-emerald-500">
                  {easyCount}
                </div>
              </div>
              <div className="rounded-2xl p-3.5 glass-pill">
                <div className="text-[11px] font-bold uppercase text-foreground-muted">
                  Hard (1d)
                </div>
                <div className="mt-1 text-xl font-extrabold text-orange-500">
                  {hardCount}
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white boss-gradient-bg shadow-sm"
              >
                <span>Back to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {nonMasteredItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => startSessionWith(nonMasteredItems)}
                  className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold glass-pill text-foreground"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Practice Again</span>
                </button>
              )}
            </div>
          </motion.div>
        ) : hasActiveCards ? (
          <div className="space-y-5">
            {/* Progress Bar */}
            <div className="flex items-center gap-3">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                <motion.div
                  initial={false}
                  animate={{
                    width: `${((index + 1) / activeQueue.length) * 100}%`,
                  }}
                  transition={{ duration: 0.3 }}
                  className="h-full rounded-full boss-gradient-bg"
                />
              </div>
              <span className="text-xs font-bold text-foreground-muted">
                {index + 1} / {activeQueue.length}
              </span>
            </div>

            <AnimatePresence mode="wait">
              {mode === "flashcard" ? (
                <motion.div
                  key={`fc-${currentCard.id}`}
                  initial={{ opacity: 0, x: 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -32 }}
                  transition={{ duration: 0.25 }}
                  style={{ perspective: 1100 }}
                  className="cursor-pointer"
                  onClick={() => setFlipped((f) => !f)}
                >
                  <motion.div
                    animate={{ rotateY: flipped ? 180 : 0 }}
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    style={{ transformStyle: "preserve-3d" }}
                    className="relative min-h-[290px] w-full"
                  >
                    {/* Front */}
                    <div
                      style={{
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                      }}
                      className="absolute inset-0 flex flex-col justify-between rounded-3xl p-7 glass-card sm:p-9"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-full px-3 py-1 text-xs font-bold"
                          style={{
                            backgroundColor: "var(--skill-listening-soft)",
                            color: "var(--skill-listening)",
                          }}
                        >
                          Interval: {currentCard.intervalDays}d
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playAudioOrSpeech({ text: currentCard.term, rate: 0.88 });
                          }}
                          className="flex h-10 w-10 items-center justify-center rounded-2xl glass-pill text-foreground hover:scale-105 transition-transform"
                          aria-label="Listen to term"
                        >
                          <Volume2 className="h-5 w-5 text-skill-listening" />
                        </button>
                      </div>

                      <div className="my-6 text-center">
                        <h2 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                          {currentCard.term}
                        </h2>
                        <p className="mt-3 text-xs font-medium text-foreground-muted">
                          Tap card to reveal Burmese meaning
                        </p>
                      </div>

                      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground-muted">
                        <RotateCw className="h-3.5 w-3.5" />
                        <span>Flip Card</span>
                      </div>
                    </div>

                    {/* Back */}
                    <div
                      style={{
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                        transform: "rotateY(180deg)",
                        borderColor: "var(--skill-reading-border)",
                      }}
                      className="absolute inset-0 flex flex-col justify-between rounded-3xl border p-7 glass-card sm:p-9"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-skill-reading">
                          {currentCard.term}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            playAudioOrSpeech({
                              text: currentCard.exampleEn ?? currentCard.term,
                              rate: 0.88,
                            });
                          }}
                          className="flex h-9 w-9 items-center justify-center rounded-xl glass-pill"
                        >
                          <Volume2 className="h-4 w-4 text-skill-reading" />
                        </button>
                      </div>

                      <div className="my-4 text-center">
                        <p className="text-2xl font-extrabold text-foreground text-mm sm:text-3xl">
                          {currentCard.meaningMm}
                        </p>
                        {currentCard.exampleEn && (
                          <p className="mt-3 rounded-2xl bg-surface-muted px-4 py-2.5 text-sm font-medium text-foreground-muted">
                            &ldquo;{currentCard.exampleEn}&rdquo;
                          </p>
                        )}
                      </div>

                      <p className="text-center text-xs font-medium text-foreground-muted">
                        Rate how well you remembered this below
                      </p>
                    </div>
                  </motion.div>
                </motion.div>
              ) : (
                /* Quick Quiz Mode */
                <motion.div
                  key={`qq-${currentCard.id}`}
                  initial={{ opacity: 0, x: 32 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -32 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-3xl p-6 glass-card sm:p-8"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-xs font-bold"
                      style={{
                        backgroundColor: "var(--skill-writing-soft)",
                        color: "var(--skill-writing)",
                      }}
                    >
                      Quick Quiz · {currentCard.intervalDays}d
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        playAudioOrSpeech({ text: currentCard.term, rate: 0.88 })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl glass-pill"
                    >
                      <Volume2 className="h-4 w-4 text-skill-writing" />
                    </button>
                  </div>

                  <h2 className="mt-4 text-center text-3xl font-extrabold text-foreground">
                    {currentCard.term}
                  </h2>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {quizChoices.map((option) => {
                      const isCorrectOpt = option === currentCard.meaningMm;
                      const isChosen = quizPicked === option;
                      const showRight = quizPicked !== null && isCorrectOpt;
                      const showWrong = quizPicked !== null && isChosen && !isCorrectOpt;

                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={quizPicked !== null}
                          onClick={() => setQuizPicked(option)}
                          className={`rounded-2xl border p-4 text-left text-sm font-bold text-mm !leading-normal transition-all ${
                            showRight
                              ? "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"
                              : showWrong
                              ? "border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-200"
                              : "glass-pill text-foreground hover:-translate-y-0.5"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Easy / Hard Action Bar */}
            <div className="grid grid-cols-2 gap-3.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => handleRate(false)}
                className="flex flex-col items-center justify-center rounded-2xl border border-orange-500/40 bg-orange-500/12 px-4 py-3.5 text-orange-700 transition-transform hover:-translate-y-0.5 dark:text-orange-200"
              >
                <span className="text-base font-extrabold">Hard</span>
                <span className="text-[11px] font-semibold opacity-80">
                  Review again in 1d (+2 XP)
                </span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => handleRate(true)}
                className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-3.5 text-emerald-700 transition-transform hover:-translate-y-0.5 dark:text-emerald-200"
              >
                <span className="text-base font-extrabold">Easy</span>
                <span className="text-[11px] font-semibold opacity-80">
                  Next: {getNextEasyLabel(currentCard.intervalDays)} (+5 XP)
                </span>
              </motion.button>
            </div>
          </div>
        ) : (
          /* Caught Up or Empty Queue State */
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl p-8 glass-card text-center sm:p-10"
          >
            <span
              className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: "var(--skill-reading-soft)",
                color: "var(--skill-reading)",
              }}
            >
              {nonMasteredItems.length > 0 ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : (
                <BookOpen className="h-7 w-7" />
              )}
            </span>

            <h2
              className={`mt-4 text-2xl font-extrabold text-foreground ${
                isMyanmar ? "text-mm" : ""
              }`}
            >
              {nonMasteredItems.length > 0
                ? isMyanmar
                  ? "ယနေ့အတွက် အားလုံးပြီးစီးပါပြီ!"
                  : "You're all caught up for today!"
                : isMyanmar
                ? "ပြန်လေ့ကျင့်ရန် စကားလုံး မရှိသေးပါ"
                : "Your SRS review queue is empty"}
            </h2>

            <p
              className={`mx-auto mt-2 max-w-md text-sm text-foreground-muted ${
                isMyanmar ? "text-mm" : "leading-relaxed"
              }`}
            >
              {nonMasteredItems.length > 0
                ? isMyanmar
                  ? `သိမ်းဆည်းထားသော စကားလုံး ${nonMasteredItems.length} ခု ရှိပါသည်။ ကြိုတင်လေ့ကျင့်လိုပါက အောက်ပါခလုတ်ကို နှိပ်ပါ။`
                  : `You have ${nonMasteredItems.length} saved item(s) scheduled for upcoming days. Want to practice early?`
                : isMyanmar
                ? "သင်ခန်းစာများမှ စကားလုံးများကို Save to Review နှိပ်၍ သိမ်းဆည်းနိုင်သည် သို့မဟုတ် အစမ်းစကားလုံး ၅ ခု ထည့်သွင်းစမ်းသပ်နိုင်ပါသည်။"
                : "Save words from lessons (or miss an exercise) to build your personal SRS queue, or load 5 starter words to try it right now."}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {nonMasteredItems.length > 0 ? (
                <button
                  type="button"
                  onClick={() => startSessionWith(nonMasteredItems)}
                  className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white boss-gradient-bg shadow-sm"
                >
                  <Flame className="h-4 w-4" />
                  <span>Practice Early ({nonMasteredItems.length})</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLoadStarters}
                  className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white boss-gradient-bg shadow-sm"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Load 5 Starter Words</span>
                </button>
              )}

              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold glass-pill text-foreground"
              >
                <span>Open Roadmap</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
