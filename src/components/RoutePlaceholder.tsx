"use client";

import React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, Map, RotateCcw } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { COPY } from "@/lib/i18n";

interface RoutePlaceholderProps {
  page: "roadmap" | "review";
}

export function RoutePlaceholder({ page }: RoutePlaceholderProps) {
  const { lang } = useApp();
  const t = COPY[lang];
  const isMyanmar = lang === "mm";
  const content = page === "roadmap" ? t.roadmapPage : t.reviewPage;
  const Icon = page === "roadmap" ? Map : RotateCcw;
  const accentVar =
    page === "roadmap" ? "var(--skill-listening)" : "var(--skill-reading)";
  const softVar =
    page === "roadmap"
      ? "var(--skill-listening-soft)"
      : "var(--skill-reading-soft)";
  const borderVar =
    page === "roadmap"
      ? "var(--skill-listening-border)"
      : "var(--skill-reading-border)";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-16 sm:px-6 lg:px-8">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full rounded-3xl p-8 glass-card sm:p-12"
      >
        <span
          className="inline-flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: softVar,
            border: `1px solid ${borderVar}`,
            color: accentVar,
          }}
        >
          <Icon className="h-6 w-6" />
        </span>

        <p
          className={`mt-5 text-xs font-semibold uppercase tracking-wider ${
            isMyanmar ? "text-mm tracking-normal" : ""
          }`}
          style={{ color: accentVar }}
        >
          {content.badge}
        </p>

        <h1
          className={`mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl ${
            isMyanmar ? "text-mm" : ""
          }`}
        >
          {content.title}
        </h1>

        <p
          className={`mt-3 max-w-xl text-base text-foreground-muted ${
            isMyanmar ? "text-mm" : "leading-relaxed"
          }`}
        >
          {content.subtitle}
        </p>

        <Link
          href="/"
          className={`mt-8 inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold glass-pill text-foreground transition-transform hover:-translate-y-0.5 ${
            isMyanmar ? "text-mm" : ""
          }`}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.nav.dashboard}</span>
        </Link>
      </motion.section>
    </div>
  );
}
