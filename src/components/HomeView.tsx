"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Headphones,
  Mic,
  PenTool,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { COPY } from "@/lib/i18n";
import { SKILL_THEMES, type SkillId } from "@/lib/skills";

const SKILL_ICONS: Record<SkillId, React.ComponentType<{ className?: string }>> = {
  foundation: Compass,
  listening: Headphones,
  speaking: Mic,
  reading: BookOpen,
  writing: PenTool,
  "boss-quiz": Trophy,
};

export function HomeView() {
  const { lang } = useApp();
  const t = COPY[lang];
  const isMyanmar = lang === "mm";

  const triggerSpark = () => {
    confetti({
      particleCount: 55,
      spread: 68,
      origin: { y: 0.62 },
      colors: ["#f59e0b", "#3b82f6", "#f97316", "#10b981", "#8b5cf6", "#f43f5e"],
    });
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative overflow-hidden rounded-3xl p-7 glass-card sm:p-12"
      >
        {/* Subtle decorative gradient corner */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-25 blur-3xl"
          style={{ background: "var(--skill-boss-quiz-gradient)" }}
        />

        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold glass-pill text-foreground-muted">
            <Sparkles className="h-3.5 w-3.5 text-skill-foundation" />
            <span className={isMyanmar ? "text-mm !leading-none" : ""}>
              {t.home.badge}
            </span>
          </span>

          <h1
            className={`mt-5 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl ${
              isMyanmar ? "text-mm sm:!leading-[1.35]" : "leading-[1.12]"
            }`}
          >
            {t.home.titleStart}
            <span className="boss-gradient-text">{t.home.titleHighlight}</span>
          </h1>

          <p
            className={`mt-4 max-w-2xl text-base text-foreground-muted sm:text-lg ${
              isMyanmar ? "text-mm" : "leading-relaxed"
            }`}
          >
            {t.home.subtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/roadmap"
              className={`group inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 active:translate-y-0 boss-gradient-bg ${
                isMyanmar ? "text-mm !py-2.5" : ""
              }`}
            >
              <span>{t.home.primaryCta}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/review"
              className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold glass-pill text-foreground transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
                isMyanmar ? "text-mm !py-2.5" : ""
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.home.secondaryCta}</span>
            </Link>

            <motion.button
              type="button"
              onClick={triggerSpark}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition-colors ${
                isMyanmar ? "text-mm !py-2.5" : ""
              }`}
              style={{
                backgroundColor: "var(--skill-foundation-soft)",
                border: "1px solid var(--skill-foundation-border)",
                color: "var(--skill-foundation)",
              }}
            >
              <Sparkles className="h-4 w-4" />
              <span>{t.home.celebrateBtn}</span>
            </motion.button>
          </div>
        </div>
      </motion.section>

      {/* 6 Skill Accent Themes Grid */}
      <section className="mt-14">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              className={`text-2xl font-bold tracking-tight text-foreground sm:text-3xl ${
                isMyanmar ? "text-mm" : ""
              }`}
            >
              {t.home.skillsHeading}
            </h2>
            <p
              className={`mt-1.5 max-w-2xl text-sm text-foreground-muted sm:text-base ${
                isMyanmar ? "text-mm" : "leading-relaxed"
              }`}
            >
              {t.home.skillsSubheading}
            </p>
          </div>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SKILL_THEMES.map((skill, index) => {
            const Icon = SKILL_ICONS[skill.id];
            return (
              <motion.article
                key={skill.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.42,
                  delay: 0.06 * index,
                  ease: "easeOut",
                }}
                whileHover={{ y: -5 }}
                className="group relative flex flex-col overflow-hidden rounded-3xl p-6 glass-card transition-shadow hover:shadow-xl"
                style={{
                  borderColor: skill.borderVar,
                }}
              >
                {/* Soft inner glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-60"
                  style={{
                    background: skill.isGradient
                      ? "var(--skill-boss-quiz-gradient)"
                      : skill.accentVar,
                  }}
                />

                <div className="relative flex items-start justify-between gap-3">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105"
                    style={{
                      background: skill.isGradient
                        ? "var(--skill-boss-quiz-gradient)"
                        : skill.softVar,
                      color: skill.isGradient ? "#ffffff" : skill.accentVar,
                      border: skill.isGradient
                        ? "none"
                        : `1px solid ${skill.borderVar}`,
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      isMyanmar ? "text-mm !leading-none" : ""
                    }`}
                    style={{
                      backgroundColor: skill.softVar,
                      color: skill.accentVar,
                    }}
                  >
                    {skill.paletteName}
                  </span>
                </div>

                <h3
                  className={`relative mt-5 text-lg font-bold tracking-tight text-foreground ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {skill.label[lang]}
                </h3>

                <p
                  className={`relative mt-2 flex-1 text-sm text-foreground-muted ${
                    isMyanmar ? "text-mm" : "leading-relaxed"
                  }`}
                >
                  {skill.description[lang]}
                </p>

                <div className="relative mt-5 flex items-center justify-between border-t border-border pt-4">
                  <span
                    className={`text-xs font-medium text-foreground-muted ${
                      isMyanmar ? "text-mm !leading-none" : ""
                    }`}
                  >
                    {t.home.skillThemeLabel}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      isMyanmar ? "text-mm !leading-none" : ""
                    }`}
                    style={{ color: skill.accentVar }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        background: skill.isGradient
                          ? "var(--skill-boss-quiz-gradient)"
                          : skill.accentVar,
                      }}
                    />
                    {t.home.readyLabel}
                  </span>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
