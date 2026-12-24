"use client";

import React from "react";
import Link from "next/link";
import { HandHeart, Lightbulb, Sparkles } from "lucide-react";
import { LogoFull } from "@/components/Brand";
import { openDonateModal } from "@/components/DonateModal";
import { openSuggestionModal } from "@/components/SuggestionModal";
import { useApp } from "@/context/AppContext";
import { COPY } from "@/lib/i18n";
import { SKILL_THEMES } from "@/lib/skills";

export function Footer() {
  const { lang } = useApp();
  const t = COPY[lang];
  const isMyanmar = lang === "mm";

  return (
    <footer className="mt-auto border-t border-border bg-surface-elevated backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          {/* Brand summary */}
          <div className="md:col-span-6">
            <Link href="/dashboard" className="inline-flex items-center focus:outline-none">
              <LogoFull showBadge showSubtitle size="md" />
            </Link>
            <p
              className={`mt-3 max-w-md text-sm text-foreground-muted ${
                isMyanmar ? "text-mm" : "leading-relaxed"
              }`}
            >
              {t.footer.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium glass-pill text-foreground-muted">
                <Sparkles className="h-3.5 w-3.5 text-skill-foundation" />
                <span className={isMyanmar ? "text-mm !leading-none" : ""}>
                  {t.footer.staticNote}
                </span>
              </div>
              <button
                type="button"
                onClick={openDonateModal}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-rose-500/25 transition-transform hover:-translate-y-0.5 hover:shadow-lg hover:shadow-rose-500/35"
              >
                <HandHeart className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                <span className={isMyanmar ? "text-mm !leading-none" : ""}>
                  {isMyanmar ? "ကူညီပံ့ပိုးရန်" : "Donate Us"}
                </span>
              </button>
              <button
                type="button"
                onClick={openSuggestionModal}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#00B4D8]/35 bg-[#006D77]/10 px-4 py-2 text-xs font-bold text-[#006D77] transition-all hover:-translate-y-0.5 hover:bg-[#006D77]/15 dark:border-[#00E5A3]/30 dark:bg-[#00B4D8]/15 dark:text-[#00E5A3] dark:hover:bg-[#00B4D8]/25"
              >
                <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                <span className={isMyanmar ? "text-mm !leading-none" : ""}>
                  {isMyanmar ? "အကြံပြုရန်" : "Suggest / Feedback"}
                </span>
              </button>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <h3
              className={`text-xs font-semibold uppercase tracking-wider text-foreground ${
                isMyanmar ? "text-mm tracking-normal" : ""
              }`}
            >
              {t.footer.navigation}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-foreground-muted">
              <li>
                <Link
                  href="/dashboard"
                  className={`transition-colors hover:text-foreground ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {t.nav.dashboard}
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard#roadmap"
                  className={`transition-colors hover:text-foreground ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {t.nav.roadmap}
                </Link>
              </li>
              <li>
                <Link
                  href="/review"
                  className={`transition-colors hover:text-foreground ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {t.nav.dailyReview}
                </Link>
              </li>
            </ul>
          </div>

          {/* Skill Themes */}
          <div className="md:col-span-3">
            <h3
              className={`text-xs font-semibold uppercase tracking-wider text-foreground ${
                isMyanmar ? "text-mm tracking-normal" : ""
              }`}
            >
              {t.footer.skills}
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-foreground-muted">
              {SKILL_THEMES.map((skill) => (
                <li key={skill.id} className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{
                      background: skill.isGradient
                        ? "var(--skill-boss-quiz-gradient)"
                        : skill.accentVar,
                    }}
                  />
                  <span className={isMyanmar ? "text-mm !leading-normal" : ""}>
                    {skill.label[lang]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border pt-6 text-xs text-foreground-muted sm:flex-row sm:items-center">
          <p className={isMyanmar ? "text-mm" : ""}>
            © {new Date().getFullYear()} {t.footer.copyright}
          </p>
          <p className="font-medium opacity-80">Plus Jakarta Sans · Noto Sans Myanmar</p>
        </div>
      </div>
    </footer>
  );
}
