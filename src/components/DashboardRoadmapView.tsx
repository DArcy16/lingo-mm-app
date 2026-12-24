"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  Flame,
  Headphones,
  HandHeart,
  Lock,
  Mic,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Unlock,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useUserStore } from "@/store/useUserStore";
import { ReminderBanner } from "@/components/ReminderBanner";
import { openDonateModal } from "@/components/DonateModal";
import { CEFR_ORDER } from "@/lib/placementScoring";
import { resolveVocabTarget } from "@/lib/vocabLoader";
import type { CEFRLevel, LessonMeta, SkillType } from "@/types/lesson";

const SKILL_META: Record<
  SkillType,
  {
    labelEn: string;
    labelMm: string;
    accentVar: string;
    softVar: string;
    borderVar: string;
    isGradient?: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  foundation: {
    labelEn: "Foundation",
    labelMm: "အခြေခံ",
    accentVar: "var(--skill-foundation)",
    softVar: "var(--skill-foundation-soft)",
    borderVar: "var(--skill-foundation-border)",
    icon: Compass,
  },
  listening: {
    labelEn: "Listening",
    labelMm: "နားထောင်",
    accentVar: "var(--skill-listening)",
    softVar: "var(--skill-listening-soft)",
    borderVar: "var(--skill-listening-border)",
    icon: Headphones,
  },
  speaking: {
    labelEn: "Speaking",
    labelMm: "ပြောဆို",
    accentVar: "var(--skill-speaking)",
    softVar: "var(--skill-speaking-soft)",
    borderVar: "var(--skill-speaking-border)",
    icon: Mic,
  },
  reading: {
    labelEn: "Reading",
    labelMm: "ဖတ်ရှု",
    accentVar: "var(--skill-reading)",
    softVar: "var(--skill-reading-soft)",
    borderVar: "var(--skill-reading-border)",
    icon: BookOpen,
  },
  writing: {
    labelEn: "Writing",
    labelMm: "ရေးသား",
    accentVar: "var(--skill-writing)",
    softVar: "var(--skill-writing-soft)",
    borderVar: "var(--skill-writing-border)",
    icon: PenTool,
  },
  boss_quiz: {
    labelEn: "Boss Quiz",
    labelMm: "Boss Quiz",
    accentVar: "var(--skill-boss-quiz)",
    softVar: "var(--skill-boss-quiz-soft)",
    borderVar: "var(--skill-boss-quiz-border)",
    isGradient: true,
    icon: Trophy,
  },
};

export function DashboardRoadmapView() {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const {
    progress,
    manifest,
    manifestLoading,
    dailyTask,
    dailyVocabDone,
    dailyLessonDone,
    dailyReviewDone,
    dailyProgressPercent,
    streakStatus,
    nickname,
    setCurrentLevel,
    setVocabStartLevel,
    hydrated,
    isHydrated,
  } = useUserStore();

  const [freeExplore, setFreeExplore] = useState(false);

  const selectedLevel: CEFRLevel = progress.currentLevel;
  const recommendedLevel: CEFRLevel | null = hydrated ? progress.recommendedLevel : null;
  const vocabTarget = resolveVocabTarget(
    hydrated ? progress.vocabStartLevel : "A1",
    hydrated ? progress.vocabDayCount : 1
  );
  const activeLevelData = manifest?.levels.find((l) => l.level === selectedLevel);
  const completedSet = new Set(progress.completedLessons);

  // XP daily ring calculation (goal = 100 XP per ring cycle)
  const xpGoal = 100;
  const xpIntoCycle = progress.xp % xpGoal;
  const xpRatio = Math.min(1, progress.xp === 0 ? 0 : xpIntoCycle === 0 ? 1 : xpIntoCycle / xpGoal);
  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - xpRatio);

  // Determine the single "current" lesson ID for pulsing highlight in selected level
  let currentLessonId: string | null = null;
  if (activeLevelData) {
    outer: for (const unit of activeLevelData.units) {
      for (const lesson of unit.lessons) {
        if (!completedSet.has(lesson.lessonId)) {
          currentLessonId = lesson.lessonId;
          break outer;
        }
      }
    }
  }

  const vocabDoneToday = hydrated && dailyVocabDone;
  const lessonDoneToday = hydrated && dailyLessonDone;
  const reviewDoneToday = hydrated && dailyReviewDone;
  const completedDailyGoals =
    (vocabDoneToday ? 1 : 0) +
    (lessonDoneToday ? 1 : 0) +
    (reviewDoneToday ? 1 : 0);
  const effectiveStreakStatus = hydrated ? streakStatus : "active";
  const isFaintEnded = effectiveStreakStatus === "ended";
  const isAtRisk = effectiveStreakStatus === "at_risk";
  const isAllComplete = hydrated && dailyProgressPercent === 100;

  const getNodeState = (lesson: LessonMeta): "completed" | "current" | "upcoming" => {
    if (completedSet.has(lesson.lessonId)) return "completed";
    if (lesson.lessonId === currentLessonId) return "current";
    return "upcoming";
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <ReminderBanner />
      {/* Header + Clear Support CTA */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-primary dark:text-brand-highlight">
            {isMyanmar ? "သင်ယူမှု ဒက်ရှ်ဘုတ်" : "Learner Hub"}
          </span>
          <h1
            className={`text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl ${
              isMyanmar ? "text-mm" : ""
            }`}
          >
            {isHydrated && nickname
              ? isMyanmar
                ? `ပြန်လည်ကြိုဆိုပါတယ်၊ ${nickname}!`
                : `Welcome back, ${nickname}!`
              : isMyanmar
              ? "ဒက်ရှ်ဘုတ်နှင့် လမ်းပြမြေပုံ"
              : "Dashboard & Roadmap"}
          </h1>
        </div>

        <motion.button
          type="button"
          onClick={openDonateModal}
          whileHover={{ y: -2, scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          className="inline-flex w-fit items-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 px-4 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-rose-500/25 transition-shadow hover:shadow-xl hover:shadow-rose-500/35"
        >
          <HandHeart className="h-4.5 w-4.5 shrink-0" strokeWidth={2.2} />
          <span className={isMyanmar ? "text-mm !leading-none" : ""}>
            {isMyanmar ? "ကူညီပံ့ပိုးရန်" : "Donate Us"}
          </span>
        </motion.button>
      </motion.div>

      {/* 4-Skill CEFR Placement Test CTA Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="mt-5"
      >
        <Link
          href="/placement-test"
          className="group flex flex-col justify-between gap-3 rounded-2xl border border-brand-accent/35 glass-card px-5 py-4 transition-all hover:-translate-y-0.5 hover:border-brand-highlight/60 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl brand-gradient-bg text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <div className={`flex flex-wrap items-center gap-2 text-sm font-extrabold text-foreground ${isMyanmar ? "text-mm !leading-normal" : ""}`}>
                <span>
                  {hydrated && progress.placementResult
                    ? isMyanmar
                      ? `သင့် CEFR အဆင့်: ${progress.placementResult.level} — ထပ်မံစစ်ဆေးရန်`
                      : `Placed at ${progress.placementResult.level} — Retake 4-Skill Level Test`
                    : isMyanmar
                    ? "CEFR အဆင့်စစ်ဆေးမည် (၅ မိနစ်) · Take Level Test"
                    : "Take Level Test (5 mins)"}
                </span>
                <span className="rounded-full bg-brand-highlight/15 px-2.5 py-0.5 text-[11px] font-extrabold text-brand-primary dark:text-brand-highlight">
                  A1 – C2
                </span>
              </div>
              <p className={`mt-0.5 text-xs text-foreground-muted ${isMyanmar ? "text-mm" : ""}`}>
                {isMyanmar
                  ? "နားထောင်၊ ပြောဆို၊ ဖတ်ရှု၊ ရေးသား စွမ်းရည် ၄ မျိုးစစ်ဆေးပြီး သင့်အဆင့်မှ တိုက်ရိုက်စတင်ပါ။"
                  : "Skip straight to your CEFR level with adaptive Listening, Speaking, Reading & Writing tasks."}
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white brand-gradient-bg shadow-sm">
            <span>{hydrated && progress.placementResult ? "Retake Test" : "Start Test"}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </motion.div>

      {/* TOP BENTO ROW */}
      <section className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 1. Daily Task Card (Animated Progress Bar + Streak Visual States) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{
            opacity: isFaintEnded ? 0.65 : 1,
            y: 0,
          }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={`relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 transition-all duration-500 lg:col-span-5 ${
            isFaintEnded
              ? "saturate-50 border border-slate-400/30 bg-slate-200/55 backdrop-blur-md dark:border-slate-700/60 dark:bg-slate-900/55"
              : isAllComplete
              ? "glass-card ring-2 ring-emerald-500/45 shadow-lg shadow-emerald-500/15"
              : "glass-card"
          }`}
          style={
            isFaintEnded
              ? undefined
              : {
                  borderColor: isAllComplete
                    ? "rgba(16, 185, 129, 0.55)"
                    : "var(--skill-boss-quiz-border)",
                }
          }
        >
          {/* Ambient glow (muted when ended, emerald when 3/3 complete, vibrant otherwise) */}
          {!isFaintEnded && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-20 blur-3xl transition-opacity duration-500"
              style={{
                background: isAllComplete
                  ? "linear-gradient(135deg, #10b981, #34d399)"
                  : "var(--skill-boss-quiz-gradient)",
              }}
            />
          )}

          <div className="relative">
            {/* Header Row with Flame State + Count */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isFaintEnded ? (
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-400/20 text-slate-500 dark:text-slate-400">
                    <Flame className="h-4 w-4" />
                  </span>
                ) : isAtRisk ? (
                  <motion.span
                    animate={{ scale: [1, 1.15, 1], opacity: [0.85, 1, 0.85] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/20 text-amber-500"
                  >
                    <Flame className="h-4 w-4 fill-current" />
                  </motion.span>
                ) : (
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-orange-500/30">
                    <Flame className="h-4 w-4 fill-current" />
                  </span>
                )}

                <span
                  className={`text-sm font-extrabold tracking-tight ${
                    isFaintEnded ? "text-slate-600 dark:text-slate-300" : "text-foreground"
                  }`}
                >
                  {isMyanmar ? "ယနေ့တာဝန်များ" : "Daily Tasks"}
                </span>
              </div>

              <span
                className={`rounded-full px-2.5 py-1 text-xs font-extrabold ${
                  isAllComplete
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : isFaintEnded
                    ? "bg-slate-400/15 text-slate-600 dark:text-slate-300"
                    : "glass-pill text-foreground"
                }`}
              >
                {completedDailyGoals}/3 Tasks Completed
              </span>
            </div>

            {/* Smooth Animated Progress Bar (0/3 -> 3/3) */}
            <div className="mt-3">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-300/60 dark:bg-slate-800/80">
                <motion.div
                  initial={false}
                  animate={{ width: `${hydrated ? dailyProgressPercent : 0}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className={`h-full rounded-full ${
                    isFaintEnded
                      ? "bg-slate-400 dark:bg-slate-500"
                      : isAllComplete
                      ? "bg-gradient-to-r from-emerald-400 to-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.65)]"
                      : "boss-gradient-bg shadow-[0_0_10px_rgba(244,63,94,0.45)]"
                  }`}
                />
              </div>
            </div>

            {/* Streak Status / Completion Badge */}
            {isAllComplete ? (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-300"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Daily Goal Complete! ✨</span>
              </motion.div>
            ) : isFaintEnded ? (
              <div className="mt-3 rounded-2xl border border-slate-400/30 bg-slate-500/10 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Streak ended — complete 1 task to reignite! </span>
                <span className="text-mm">
                  (Streak ပြတ်သွားပါပြီ — ပြန်စဖို့ ၁ ခုလုပ်လိုက်ပါ!)
                </span>
              </div>
            ) : isAtRisk ? (
              <motion.div
                animate={{ opacity: [0.85, 1, 0.85] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/12 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300"
              >
                <Flame className="h-3.5 w-3.5 fill-current" />
                <span>Keep your streak alive today</span>
              </motion.div>
            ) : null}

            {/* 3 Daily Goals Checklist */}
            <div className="mt-4 space-y-2.5">
              {/* Goal 1: Daily Vocab */}
              <div className="rounded-2xl border border-border glass-pill transition-all">
                <Link
                  href="/vocab"
                  className="group flex items-center justify-between gap-3 p-3 transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                        vocabDoneToday
                          ? "border-emerald-500 bg-emerald-500 text-white"
                          : isFaintEnded
                          ? "border-slate-400/50 bg-slate-400/10 text-slate-500"
                          : "border-skill-foundation bg-skill-foundation/10 text-skill-foundation"
                      }`}
                    >
                      {vocabDoneToday ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <span className="text-xs font-extrabold">1</span>}
                    </span>
                    <div className="min-w-0">
                      <div className={`truncate text-sm font-bold text-foreground ${isMyanmar ? "text-mm !leading-normal" : ""}`}>
                        {isMyanmar
                          ? `နေ့စဉ်ဝေါဟာရ · Day ${vocabTarget.userDayCount} (${vocabTarget.effectiveLevel})`
                          : `Daily Vocab · Day ${vocabTarget.userDayCount} (${vocabTarget.effectiveLevel})`}
                      </div>
                      <div className="truncate text-[11px] text-foreground-muted">
                        {isMyanmar ? "စကားလုံးသစ် ၈ လုံး — ၂ မိနစ် (+30 XP)" : "8 New Words — 2 mins (+30 XP)"}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-foreground-muted transition-transform group-hover:translate-x-0.5" />
                </Link>
                <div className="flex items-center justify-between gap-2 border-t border-border/60 px-3 py-1.5">
                  <label
                    htmlFor="dashboard-vocab-level-select"
                    className="text-[11px] font-semibold text-foreground-muted"
                  >
                    {isMyanmar ? "ဝေါဟာရအဆင့် ပြောင်းရန်" : "Change Vocab Level"}
                  </label>
                  <select
                    id="dashboard-vocab-level-select"
                    value={hydrated ? progress.vocabStartLevel : "A1"}
                    onChange={(e) => setVocabStartLevel(e.target.value as CEFRLevel)}
                    className="rounded-lg border border-border bg-surface/80 px-2 py-0.5 text-[11px] font-bold text-foreground focus:border-brand-accent focus:outline-none"
                  >
                    {CEFR_ORDER.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                        {recommendedLevel === lvl ? " (Recommended)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Goal 2: Next Lesson */}
              <Link
                href={
                  dailyTask.nextLesson
                    ? `/lesson?id=${dailyTask.nextLesson.lessonId}`
                    : "/dashboard#roadmap"
                }
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border p-3 glass-pill transition-all hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                      lessonDoneToday
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : isFaintEnded
                        ? "border-slate-400/50 bg-slate-400/10 text-slate-500"
                        : "border-skill-listening bg-skill-listening/10 text-skill-listening"
                    }`}
                  >
                    {lessonDoneToday ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <span className="text-xs font-extrabold">2</span>}
                  </span>
                  <div className="min-w-0">
                    <div className={`truncate text-sm font-bold text-foreground ${isMyanmar ? "text-mm !leading-normal" : ""}`}>
                      {dailyTask.nextLesson
                        ? isMyanmar
                          ? dailyTask.nextLesson.titleMm
                          : dailyTask.nextLesson.titleEn
                        : manifestLoading
                        ? "Loading next lesson..."
                        : "All lessons completed!"}
                    </div>
                    <div className="truncate text-[11px] text-foreground-muted">
                      {dailyTask.nextLesson
                        ? `${dailyTask.nextLesson.skill.replace("_", " ")} · ${dailyTask.nextLesson.durationMin} min · +${dailyTask.nextLesson.xpReward} XP`
                        : "Explore Roadmap"}
                    </div>
                  </div>
                </div>
                <Play className={`h-3.5 w-3.5 shrink-0 fill-current ${isFaintEnded ? "text-slate-400" : "text-skill-listening"}`} />
              </Link>

              {/* Goal 3: Daily SRS Review */}
              <Link
                href="/review"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border p-3 glass-pill transition-all hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                      reviewDoneToday
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : isFaintEnded
                        ? "border-slate-400/50 bg-slate-400/10 text-slate-500"
                        : "border-skill-reading bg-skill-reading/10 text-skill-reading"
                    }`}
                  >
                    {reviewDoneToday ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <span className="text-xs font-extrabold">3</span>}
                  </span>
                  <div className="min-w-0">
                    <div className={`truncate text-sm font-bold text-foreground ${isMyanmar ? "text-mm !leading-normal" : ""}`}>
                      {isMyanmar ? "နေ့စဉ် SRS ပြန်လေ့ကျင့်ခြင်း" : "Daily SRS Review"}
                    </div>
                    <div className="truncate text-[11px] text-foreground-muted">
                      {dailyTask.totalDueReviews > 0
                        ? `${dailyTask.totalDueReviews} due today`
                        : `${progress.srsQueue.length} saved in queue`}
                    </div>
                  </div>
                </div>
                <RotateCcw className={`h-3.5 w-3.5 shrink-0 ${isFaintEnded ? "text-slate-400" : "text-skill-reading"}`} />
              </Link>
            </div>
          </div>
        </motion.div>

        {/* 2. Streak & XP Progress Ring */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="flex flex-col items-center justify-between gap-4 rounded-3xl p-6 glass-card sm:flex-row lg:col-span-3 lg:flex-col lg:items-center lg:justify-center lg:text-center"
        >
          <div className="relative flex h-28 w-28 items-center justify-center">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth="9"
              />
              <motion.circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="url(#xpRingGradient)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={{ strokeDashoffset: ringCircumference }}
                animate={{ strokeDashoffset: ringDashOffset }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              />
              <defs>
                <linearGradient id="xpRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f59e0b" />
                  <stop offset="50%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute flex flex-col items-center leading-none">
              <span className="text-xl font-extrabold text-foreground">
                {hydrated ? progress.xp : 0}
              </span>
              <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground-muted">
                Total XP
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center sm:items-start lg:items-center">
            <div
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: "var(--skill-foundation-soft)",
                border: "1px solid var(--skill-foundation-border)",
                color: "var(--skill-foundation)",
              }}
            >
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>
                {hydrated ? progress.streakCount : 0}{" "}
                {isMyanmar ? "ရက်ဆက်တိုက်" : "day streak"}
              </span>
            </div>
            <p className="mt-2 text-xs text-foreground-muted">
              {xpIntoCycle}/{xpGoal} XP to next milestone
            </p>
          </div>
        </motion.div>

        {/* 3. CEFR Level Selector (A1-C2) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="rounded-3xl p-6 glass-card lg:col-span-4"
        >
          <div className="flex items-center justify-between">
            <h2
              className={`text-sm font-bold uppercase tracking-wider text-foreground ${
                isMyanmar ? "text-mm tracking-normal" : ""
              }`}
            >
              {isMyanmar ? "CEFR အဆင့် ရွေးချယ်ရန်" : "CEFR Level Selector"}
            </h2>
            <span className="text-xs font-semibold text-foreground-muted">
              A1–C2
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
            {(manifest?.levels ?? []).map((lvl) => {
              const allLessons = lvl.units.flatMap((u) => u.lessons);
              const doneCount = allLessons.filter((l) =>
                completedSet.has(l.lessonId)
              ).length;
              const pct =
                allLessons.length > 0
                  ? Math.round((doneCount / allLessons.length) * 100)
                  : 0;
              const isSelected = lvl.level === selectedLevel;

              return (
                <button
                  key={lvl.level}
                  type="button"
                  onClick={() => setCurrentLevel(lvl.level)}
                  className={`flex flex-col rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 ${
                    isSelected
                      ? "bg-white/90 shadow-md dark:bg-slate-800/90"
                      : "glass-pill hover:bg-surface-elevated"
                  }`}
                  style={{
                    borderColor: isSelected
                      ? "var(--skill-boss-quiz-border)"
                      : "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-extrabold text-foreground">
                        {lvl.level}
                      </span>
                      {recommendedLevel === lvl.level && (
                        <span className="rounded-full bg-brand-highlight/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-brand-primary dark:text-brand-highlight">
                          Recommended
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-foreground-muted">
                      {pct}%
                    </span>
                  </div>
                  <span
                    className={`mt-0.5 truncate text-[11px] text-foreground-muted ${
                      isMyanmar ? "text-mm !leading-normal" : ""
                    }`}
                  >
                    {isMyanmar ? lvl.titleMm : lvl.titleEn}
                  </span>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                      className="h-full rounded-full boss-gradient-bg"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* VISUAL UNIT ROADMAP */}
      <section id="roadmap" className="mt-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              className={`text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl ${
                isMyanmar ? "text-mm" : ""
              }`}
            >
              {activeLevelData
                ? `${activeLevelData.level} · ${
                    isMyanmar ? activeLevelData.titleMm : activeLevelData.titleEn
                  }`
                : isMyanmar
                ? "သင်ခန်းစာ လမ်းပြမြေပုံ"
                : "Unit Roadmap"}
            </h2>
            <p
              className={`mt-1 text-sm text-foreground-muted ${
                isMyanmar ? "text-mm" : ""
              }`}
            >
              {activeLevelData
                ? isMyanmar
                  ? activeLevelData.descriptionMm
                  : activeLevelData.descriptionEn
                : ""}
            </p>
          </div>

          {/* Free Explore Toggle */}
          <button
            type="button"
            onClick={() => setFreeExplore((prev) => !prev)}
            className={`inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all ${
              freeExplore
                ? "boss-gradient-bg text-white shadow-sm"
                : "glass-pill text-foreground-muted hover:text-foreground"
            }`}
          >
            {freeExplore ? (
              <Unlock className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span className={isMyanmar ? "text-mm !leading-none" : ""}>
              {isMyanmar ? "လွတ်လပ်စွာ လေ့လာရန်" : "Free Explore"}:{" "}
              {freeExplore ? "ON" : "OFF"}
            </span>
          </button>
        </div>

        {/* Unit Cards Grid */}
        {manifestLoading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-64 rounded-3xl glass-card animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            {(activeLevelData?.units ?? []).map((unit, uIdx) => {
              const completedInUnit = unit.lessons.filter((l) =>
                completedSet.has(l.lessonId)
              ).length;
              const unitPct = Math.round(
                (completedInUnit / unit.lessons.length) * 100
              );

              return (
                <motion.article
                  key={unit.unitId}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: 0.42,
                    delay: Math.min((uIdx % 4) * 0.05, 0.2),
                  }}
                  className="flex flex-col overflow-hidden rounded-3xl glass-card"
                >
                  {/* Illustrated Unit Banner */}
                  <div className="relative h-36 overflow-hidden">
                    <img
                      src={unit.coverImage}
                      alt={unit.unitTitleEn}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
                    <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                          Unit {unit.unitNumber}
                        </span>
                        <h3
                          className={`text-lg font-extrabold leading-tight ${
                            isMyanmar ? "text-mm" : ""
                          }`}
                        >
                          {isMyanmar ? unit.unitTitleMm : unit.unitTitleEn}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded-full bg-white/18 px-2.5 py-1 text-xs font-bold backdrop-blur-md">
                        {completedInUnit}/6 · {unitPct}%
                      </span>
                    </div>
                  </div>

                  {/* Animated 6-Lesson Node Path */}
                  <div className="relative p-5">
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                      {unit.lessons.map((lesson, idx) => {
                        const meta = SKILL_META[lesson.skill];
                        const Icon = meta.icon;
                        const state = getNodeState(lesson);
                        const isInteractive =
                          freeExplore || state !== "upcoming";
                        const bestScore = progress.lessonScores[lesson.lessonId];

                        const nodeContent = (
                          <div className="group flex flex-col items-center text-center">
                            <div className="relative flex h-12 w-12 items-center justify-center">
                              {/* Pulsing ring for Current node */}
                              {state === "current" && (
                                <motion.span
                                  aria-hidden="true"
                                  animate={{
                                    scale: [1, 1.32, 1],
                                    opacity: [0.65, 0, 0.65],
                                  }}
                                  transition={{
                                    duration: 2,
                                    repeat: Infinity,
                                    ease: "easeInOut",
                                  }}
                                  className="absolute inset-0 rounded-2xl"
                                  style={{
                                    border: `2px solid ${meta.accentVar}`,
                                  }}
                                />
                              )}

                              <span
                                className={`relative flex h-11 w-11 items-center justify-center rounded-2xl transition-transform ${
                                  isInteractive
                                    ? "group-hover:scale-110 group-hover:-translate-y-0.5"
                                    : "opacity-50"
                                }`}
                                style={{
                                  background:
                                    state === "completed" || meta.isGradient
                                      ? meta.isGradient
                                        ? "var(--skill-boss-quiz-gradient)"
                                        : meta.accentVar
                                      : state === "current"
                                      ? meta.softVar
                                      : "var(--surface-muted)",
                                  color:
                                    state === "completed" || meta.isGradient
                                      ? "#ffffff"
                                      : state === "current"
                                      ? meta.accentVar
                                      : "var(--foreground-muted)",
                                  border:
                                    state === "current"
                                      ? `2px solid ${meta.accentVar}`
                                      : `1px solid ${
                                          state === "upcoming" && !freeExplore
                                            ? "var(--border-subtle)"
                                            : meta.borderVar
                                        }`,
                                }}
                              >
                                {state === "completed" ? (
                                  <Check className="h-5 w-5" strokeWidth={2.5} />
                                ) : state === "upcoming" && !freeExplore ? (
                                  <Lock className="h-4 w-4" />
                                ) : (
                                  <Icon className="h-4.5 w-4.5" />
                                )}
                              </span>
                            </div>

                            <span
                              className={`mt-1.5 text-[11px] font-semibold leading-tight ${
                                state === "upcoming" && !freeExplore
                                  ? "text-foreground-muted opacity-70"
                                  : "text-foreground"
                              } ${isMyanmar ? "text-mm !leading-normal" : ""}`}
                            >
                              {isMyanmar ? meta.labelMm : meta.labelEn}
                            </span>

                            <span className="mt-0.5 text-[10px] text-foreground-muted">
                              {state === "completed" && bestScore !== undefined
                                ? `${bestScore}%`
                                : `L${idx + 1}`}
                            </span>
                          </div>
                        );

                        if (!isInteractive) {
                          return (
                            <div
                              key={lesson.lessonId}
                              title="Complete previous lessons or toggle Free Explore"
                              className="cursor-not-allowed"
                            >
                              {nodeContent}
                            </div>
                          );
                        }

                        return (
                          <Link
                            key={lesson.lessonId}
                            href={`/lesson?id=${lesson.lessonId}`}
                            title={
                              isMyanmar ? lesson.titleMm : lesson.titleEn
                            }
                          >
                            {nodeContent}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
