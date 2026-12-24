"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Headphones,
  Languages,
  Mic,
  PenTool,
  Play,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useUserStore } from "@/store/useUserStore";
import { HomeReviewsSection } from "@/components/reviews/HomeReviewsSection";
import type { SkillType } from "@/types/lesson";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1600&q=85";

interface LoopCard {
  step: string;
  skill: SkillType;
  titleEn: string;
  titleMm: string;
  subtitleEn: string;
  subtitleMm: string;
  imageUrl: string;
  accentVar: string;
  softVar: string;
  borderVar: string;
  isGradient?: boolean;
  colSpan: string;
  icon: React.ComponentType<{ className?: string }>;
}

const LOOP_CARDS: LoopCard[] = [
  {
    step: "01",
    skill: "foundation",
    titleEn: "Foundation",
    titleMm: "အခြေခံနှင့် ဝေါဟာရ",
    subtitleEn:
      "Learn core vocabulary, phonetic hints, and clear grammar patterns explained side-by-side in Burmese.",
    subtitleMm:
      "အခြေခံဝေါဟာရ၊ အသံထွက်နှင့် သဒ္ဒါပုံစံများကို မြန်မာဘာသာဖြင့် ရှင်းလင်းစွာ စတင်လေ့လာပါ။",
    imageUrl:
      "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80",
    accentVar: "var(--skill-foundation)",
    softVar: "var(--skill-foundation-soft)",
    borderVar: "var(--skill-foundation-border)",
    colSpan: "md:col-span-2 lg:col-span-7",
    icon: Compass,
  },
  {
    step: "02",
    skill: "listening",
    titleEn: "Listening",
    titleMm: "နားထောင်ခြင်း",
    subtitleEn:
      "Train your ear with slow & natural speech plus Myanmar pronunciation tips.",
    subtitleMm:
      "သဘာဝကျသော အသံနှင့် မြန်မာလေ့လာသူများအတွက် အသံထွက်အကြံပြုချက်များ။",
    imageUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80",
    accentVar: "var(--skill-listening)",
    softVar: "var(--skill-listening-soft)",
    borderVar: "var(--skill-listening-border)",
    colSpan: "md:col-span-1 lg:col-span-5",
    icon: Headphones,
  },
  {
    step: "03",
    skill: "speaking",
    titleEn: "Speaking",
    titleMm: "ပြောဆိုခြင်း",
    subtitleEn:
      "Practice stressed syllables, shadowing drills, and real-life mini roleplays.",
    subtitleMm:
      "အသံတုလေ့ကျင့်ခန်းများနှင့် လက်တွေ့စကားပြော အခန်းကဏ္ဍလေ့ကျင့်မှုများ။",
    imageUrl:
      "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=80",
    accentVar: "var(--skill-speaking)",
    softVar: "var(--skill-speaking-soft)",
    borderVar: "var(--skill-speaking-border)",
    colSpan: "md:col-span-1 lg:col-span-4",
    icon: Mic,
  },
  {
    step: "04",
    skill: "reading",
    titleEn: "Reading",
    titleMm: "ဖတ်ရှုခြင်း",
    subtitleEn:
      "Read chats, menus, emails, and stories with tappable Burmese glossary terms.",
    subtitleMm:
      "နှိပ်၍အဓိပ္ပာယ်ကြည့်နိုင်သော မြန်မာဝေါဟာရရှင်းလင်းချက်များဖြင့် ဖတ်ရှုပါ။",
    imageUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=80",
    accentVar: "var(--skill-reading)",
    softVar: "var(--skill-reading-soft)",
    borderVar: "var(--skill-reading-border)",
    colSpan: "md:col-span-1 lg:col-span-4",
    icon: BookOpen,
  },
  {
    step: "05",
    skill: "writing",
    titleEn: "Writing",
    titleMm: "ရေးသားခြင်း",
    subtitleEn:
      "Flip Burmese word order into natural English using visual block builders.",
    subtitleMm:
      "မြန်မာဝါကျတည်ဆောက်ပုံမှ အင်္ဂလိပ်ဝါကျသို့ လွယ်ကူစွာ ပြောင်းလဲရေးသားပါ။",
    imageUrl:
      "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1000&q=80",
    accentVar: "var(--skill-writing)",
    softVar: "var(--skill-writing-soft)",
    borderVar: "var(--skill-writing-border)",
    colSpan: "md:col-span-1 lg:col-span-4",
    icon: PenTool,
  },
  {
    step: "06",
    skill: "boss_quiz",
    titleEn: "Boss Quiz",
    titleMm: "အခန်းဆုံး စစ်ဆေးမှု",
    subtitleEn:
      "Combine every skill inside a fast 80%-pass milestone challenge with XP rewards, SRS review saving, and confetti celebrations.",
    subtitleMm:
      "ကျွမ်းကျင်မှုအားလုံး ပေါင်းစပ်စစ်ဆေးပြီး ၈၀% အောင်မြင်ပါက XP နှင့် ဂုဏ်ပြုဆုလာဘ်များ ရယူပါ။",
    imageUrl:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1400&q=80",
    accentVar: "var(--skill-boss-quiz)",
    softVar: "var(--skill-boss-quiz-soft)",
    borderVar: "var(--skill-boss-quiz-border)",
    isGradient: true,
    colSpan: "md:col-span-2 lg:col-span-12",
    icon: Trophy,
  },
];

export function LandingView() {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const { progress, dailyTask, hydrated } = useUserStore();

  const hasStarted = hydrated && progress.completedLessons.length > 0;
  const primaryHref =
    hasStarted && dailyTask.nextLesson
      ? `/lesson?id=${dailyTask.nextLesson.lessonId}`
      : "/dashboard";

  return (
    <div className="flex flex-col">
      {/* FULL-BLEED ANIMATED HERO */}
      <section className="relative overflow-hidden border-b border-border">
        {/* Background photography + adaptive scrim */}
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          <img
            src={HERO_IMAGE}
            alt="Students learning English together"
            className="h-full w-full object-cover object-center opacity-20 dark:opacity-15 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-surface/75 via-surface/85 to-surface" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:px-8">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold glass-pill text-foreground-muted">
              <Sparkles className="h-3.5 w-3.5 text-skill-foundation" />
              <span className={isMyanmar ? "text-mm !leading-none" : ""}>
                {isMyanmar
                  ? "A1 မှ C2 အထိ အခန်း ၆ မျိုး သင်ယူမှုစနစ်"
                  : "CEFR A1–C2 · Bilingual Myanmar English"}
              </span>
            </div>

            <h1
              className={`mt-6 text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl ${
                isMyanmar ? "text-mm sm:!leading-[1.3]" : "leading-[1.06]"
              }`}
            >
              {isMyanmar ? (
                <>
                  အင်္ဂလိပ်စာကို{" "}
                  <span className="boss-gradient-text">
                    မြန်မာလို နားလည်ပြီး
                  </span>{" "}
                  ယုံကြည်မှုရှိစွာ ပြောဆိုပါ
                </>
              ) : (
                <>
                  Master English with{" "}
                  <span className="boss-gradient-text">clarity, rhythm</span> &
                  Myanmar guidance
                </>
              )}
            </h1>

            <p
              className={`mt-5 max-w-2xl text-base text-foreground-muted sm:text-lg ${
                isMyanmar ? "text-mm" : "leading-relaxed"
              }`}
            >
              {isMyanmar
                ? "အခြေခံဝေါဟာရမှစ၍ နားထောင်၊ ပြောဆို၊ ဖတ်ရှု၊ ရေးသားခြင်းနှင့် Boss Quiz အထိ တစ်ဆင့်ချင်း လေ့ကျင့်နိုင်သော ၁၀၀% Client-Side သင်ယူမှု ပလက်ဖောင်း။"
                : "Follow a structured 6-step loop across every unit—Foundation, Listening, Speaking, Reading, Writing, and Boss Quiz—with instant Burmese support, audio practice, and local streak tracking."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href={primaryHref}
                className={`group inline-flex items-center gap-2.5 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white boss-gradient-bg shadow-lg shadow-rose-500/20 transition-all hover:-translate-y-0.5 hover:shadow-xl ${
                  isMyanmar ? "text-mm !py-3" : ""
                }`}
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {hasStarted
                    ? isMyanmar
                      ? "ဆက်လက်လေ့လာရန်"
                      : "Continue Learning"
                    : isMyanmar
                    ? "စတင်လေ့လာရန်"
                    : "Start Learning"}
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>

              <Link
                href="/dashboard"
                className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-semibold glass-pill text-foreground transition-transform hover:-translate-y-0.5 ${
                  isMyanmar ? "text-mm !py-3" : ""
                }`}
              >
                <span>
                  {isMyanmar ? "ဒက်ရှ်ဘုတ်နှင့် လမ်းပြမြေပုံ" : "Open Roadmap"}
                </span>
              </Link>
            </div>

            {/* 4-Skill CEFR Placement Test CTA Card */}
            <Link
              href="/placement-test"
              className="mt-5 flex max-w-xl items-center justify-between gap-4 rounded-2xl border border-brand-accent/35 glass-card p-4 transition-all hover:-translate-y-0.5 hover:border-brand-highlight/60"
            >
              <div className="flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl brand-gradient-bg text-white shadow-sm">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div>
                  <div className={`text-sm font-extrabold text-foreground ${isMyanmar ? "text-mm !leading-normal" : ""}`}>
                    {isMyanmar ? "အဆင့်စစ်ဆေးမည် (၅ မိနစ်) · Take Level Test" : "Take Level Test (5 mins)"}
                  </div>
                  <div className={`text-xs text-foreground-muted ${isMyanmar ? "text-mm" : ""}`}>
                    {isMyanmar
                      ? "နားထောင်၊ ပြောဆို၊ ဖတ်ရှု၊ ရေးသား စစ်ဆေးပြီး သင့် CEFR အဆင့်မှ တိုက်ရိုက်စတင်ပါ"
                      : "Test Listening, Speaking, Reading & Writing to skip straight to your CEFR level"}
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4.5 w-4.5 shrink-0 text-brand-primary dark:text-brand-highlight" />
            </Link>

            {/* Subtle stats row */}
            <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-border pt-6 text-sm">
              <div>
                <div className="text-xl font-extrabold text-foreground">
                  6 Levels
                </div>
                <div
                  className={`text-xs text-foreground-muted ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {isMyanmar ? "A1 မှ C2 အထိ" : "CEFR A1 to C2"}
                </div>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <div className="text-xl font-extrabold text-foreground">
                  6 Skills
                </div>
                <div
                  className={`text-xs text-foreground-muted ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {isMyanmar ? "အခန်းတိုင်း လေ့ကျင့်မှု ၆ ခု" : "Per unit loop"}
                </div>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <div className="text-xl font-extrabold text-foreground">
                  SRS Queue
                </div>
                <div
                  className={`text-xs text-foreground-muted ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {isMyanmar ? "၁ → ၃ → ၇ ရက် ပြန်လေ့ကျင့်" : "1d → 3d → 7d intervals"}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Animated Hero Image + Floating UI Preview Cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: "easeOut" }}
            className="relative lg:col-span-5"
          >
            <div className="relative overflow-hidden rounded-[2rem] border border-border glass-card p-2 shadow-2xl">
              <div className="relative aspect-[4/4.3] overflow-hidden rounded-[1.5rem]">
                <img
                  src={HERO_IMAGE}
                  alt="Interactive English learning session"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

                {/* Bottom overlay card inside frame */}
                <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/20 bg-slate-950/55 p-4 text-white backdrop-blur-md">
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    <span>Unit 1 · Lesson 1</span>
                    <span>Foundation</span>
                  </div>
                  <p className="mt-1 text-base font-bold">
                    &ldquo;Nice to meet you!&rdquo;
                  </p>
                  <p className="mt-0.5 text-sm text-white/85 text-mm">
                    တွေ့ရတာ ဝမ်းသာပါတယ်
                  </p>
                </div>
              </div>
            </div>

            {/* Floating Translation Pill */}
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -left-4 top-8 z-10 flex items-center gap-2.5 rounded-2xl px-4 py-2.5 glass-card shadow-xl sm:-left-8"
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--skill-reading-soft)",
                  color: "var(--skill-reading)",
                }}
              >
                <Languages className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <div className="text-xs font-bold text-foreground">
                  Good morning
                </div>
                <div className="text-[11px] text-foreground-muted text-mm !leading-normal">
                  မင်္ဂလာနံနက်ခင်းပါ
                </div>
              </div>
            </motion.div>

            {/* Floating Streak Badge */}
            <motion.div
              animate={{ y: [0, 7, 0] }}
              transition={{
                duration: 4.2,
                delay: 0.4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -right-3 bottom-24 z-10 flex items-center gap-2.5 rounded-2xl px-4 py-2.5 glass-card shadow-xl sm:-right-7"
              style={{ borderColor: "var(--skill-foundation-border)" }}
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--skill-foundation-soft)",
                  color: "var(--skill-foundation)",
                }}
              >
                <Flame className="h-4 w-4 fill-current" />
              </span>
              <div className="leading-tight">
                <div className="text-xs font-extrabold text-foreground">
                  {hydrated && progress.streakCount > 0
                    ? `${progress.streakCount} Day Streak`
                    : "5 Day Streak"}
                </div>
                <div className="text-[11px] font-medium text-foreground-muted">
                  +20 XP today
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* INTERACTIVE BENTO GRID: 6-LESSON LOOP */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-skill-listening">
              {isMyanmar ? "သင်ခန်းစာ လည်ပတ်ပုံ" : "The 6-Lesson Learning Loop"}
            </span>
            <h2
              className={`mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl ${
                isMyanmar ? "text-mm" : ""
              }`}
            >
              {isMyanmar
                ? "အခြေခံမှ Boss Quiz အထိ တစ်ဆင့်ချင်း တိုးတက်ပါ"
                : "Foundation → 4 Core Skills → Boss Quiz"}
            </h2>
            <p
              className={`mt-3 text-base text-foreground-muted ${
                isMyanmar ? "text-mm" : "leading-relaxed"
              }`}
            >
              {isMyanmar
                ? "အခန်းတိုင်းတွင် လက်တွေ့အသုံးဝင်သော ကျွမ်းကျင်မှု ၆ ခုလုံး ပါဝင်သောကြောင့် မျှတစွာ တိုးတက်စေပါသည်။"
                : "Every unit follows the same balanced rhythm so reading, listening, speaking, and writing reinforce one another."}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-foreground hover:text-skill-boss-quiz transition-colors"
          >
            <span>{isMyanmar ? "လမ်းပြမြေပုံ ကြည့်ရန်" : "Explore Dashboard"}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
          {LOOP_CARDS.map((card, index) => {
            const Icon = card.icon;
            return (
              <motion.article
                key={card.skill}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.48,
                  delay: Math.min(index * 0.06, 0.3),
                  ease: "easeOut",
                }}
                whileHover={{ y: -6 }}
                className={`group relative overflow-hidden rounded-3xl border border-border glass-card ${card.colSpan} ${
                  card.skill === "boss_quiz" ? "min-h-[240px]" : "min-h-[280px]"
                }`}
                style={{ borderColor: card.borderVar }}
              >
                {/* Background image with smooth zoom */}
                <img
                  src={card.imageUrl}
                  alt={card.titleEn}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                {/* Glassmorphic gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-slate-950/25 transition-opacity group-hover:opacity-95" />

                {/* Card content */}
                <div className="relative flex h-full flex-col justify-between p-6 text-white sm:p-7">
                  <div className="flex items-center justify-between">
                    <span
                      className="inline-flex h-11 w-11 items-center justify-center rounded-2xl backdrop-blur-md"
                      style={{
                        background: card.isGradient
                          ? "var(--skill-boss-quiz-gradient)"
                          : "rgba(255,255,255,0.16)",
                        border: "1px solid rgba(255,255,255,0.28)",
                      }}
                    >
                      <Icon className="h-5 w-5 text-white" />
                    </span>
                    <span
                      className="rounded-full px-3 py-1 text-xs font-bold backdrop-blur-md"
                      style={{
                        backgroundColor: "rgba(15, 23, 42, 0.55)",
                        border: `1px solid ${card.borderVar}`,
                        color: "#ffffff",
                      }}
                    >
                      Step {card.step}
                    </span>
                  </div>

                  <div className="mt-10 max-w-xl">
                    <h3
                      className={`text-2xl font-extrabold tracking-tight ${
                        isMyanmar ? "text-mm" : ""
                      }`}
                    >
                      {isMyanmar ? card.titleMm : card.titleEn}
                    </h3>
                    <p
                      className={`mt-2 text-sm text-white/85 ${
                        isMyanmar ? "text-mm" : "leading-relaxed"
                      }`}
                    >
                      {isMyanmar ? card.subtitleMm : card.subtitleEn}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* What Myanmar Learners Say (Home Screen Reviews Section) */}
      <HomeReviewsSection />
    </div>
  );
}
