"use client";

import React, { useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { ArrowLeftRight, PenTool, Volume2 } from "lucide-react";
import type { CEFRLevel, WritingPatternSlide } from "@/types/lesson";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

interface WritingPatternSlideViewProps {
  slide: WritingPatternSlide;
  level: CEFRLevel;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

const ROLE_COLORS: Record<string, string> = {
  subject: "#f59e0b",
  verb: "#3b82f6",
  object: "#10b981",
  time: "#8b5cf6",
  other: "#ec4899",
};

export function WritingPatternSlideView({
  slide,
  level,
  showMm,
  accentVar,
  softVar,
  borderVar,
}: WritingPatternSlideViewProps) {
  const [viewMode, setViewMode] = useState<"compare" | "burmese" | "english">(
    "compare"
  );

  const isAdvanced = level === "B1" || level === "B2" || level === "C1" || level === "C2";
  const englishFullSentence = slide.englishOrderBlocks
    .map((b) => b.textEn)
    .join(" ");

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{ backgroundColor: softVar, color: accentVar }}
          >
            <PenTool className="h-3.5 w-3.5" />
            {isAdvanced
              ? `Clause Structure (${level})`
              : `Burmese SOV → English SVO (${level})`}
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">
            {slide.patternTitleEn}
          </h2>
          {showMm && (
            <p className="mt-0.5 text-base font-semibold text-foreground-muted text-mm">
              {slide.patternTitleMm}
            </p>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 rounded-full p-1 glass-pill">
          {(
            [
              { id: "compare", label: "Compare" },
              { id: "burmese", label: "MM" },
              { id: "english", label: "EN" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                viewMode === tab.id ? "text-white" : "text-foreground-muted"
              }`}
              style={
                viewMode === tab.id ? { backgroundColor: accentVar } : undefined
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Animated Sentence Structure Visualizer */}
      <LayoutGroup id={`wp-${slide.id}`}>
        <div className="space-y-4">
          {/* Burmese Order Track */}
          {(viewMode === "compare" || viewMode === "burmese") && (
            <motion.div
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-border p-5 glass-pill"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-foreground-muted">
                  Burmese Order (SOV)
                </span>
                {viewMode === "burmese" && (
                  <button
                    type="button"
                    onClick={() => setViewMode("english")}
                    className="inline-flex items-center gap-1 text-xs font-bold"
                    style={{ color: accentVar }}
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Flip to English
                  </button>
                )}
              </div>

              <div className="mt-3 flex flex-wrap gap-2.5">
                {slide.burmeseOrderBlocks.map((block, idx) => {
                  const color = ROLE_COLORS[block.role] ?? accentVar;
                  return (
                    <motion.div
                      key={`mm-${block.role}-${idx}`}
                      layout
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="rounded-2xl border bg-surface-elevated px-4 py-2.5 text-center shadow-sm"
                      style={{ borderColor: `${color}55` }}
                    >
                      <span
                        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                        style={{ backgroundColor: color }}
                      >
                        {block.label}
                      </span>
                      <div className="mt-1.5 text-base font-bold text-foreground text-mm !leading-normal">
                        {block.textMm}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* English Order Track */}
          {(viewMode === "compare" || viewMode === "english") && (
            <motion.div
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border p-5"
              style={{ backgroundColor: softVar, borderColor: borderVar }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="text-[11px] font-extrabold uppercase tracking-wider"
                  style={{ color: accentVar }}
                >
                  {isAdvanced ? "Target English Structure" : "English Order (SVO)"}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    playAudioOrSpeech({ text: englishFullSentence, rate: 0.9 })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: accentVar }}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Hear Sentence</span>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2.5">
                {slide.englishOrderBlocks.map((block, idx) => {
                  const color = ROLE_COLORS[block.role] ?? accentVar;
                  return (
                    <motion.div
                      key={`en-${block.role}-${idx}`}
                      layout
                      transition={{ type: "spring", stiffness: 360, damping: 28 }}
                      className="rounded-2xl border bg-white/90 px-4 py-2.5 text-center shadow-sm dark:bg-slate-900/85"
                      style={{ borderColor: `${color}66` }}
                    >
                      <span
                        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                        style={{ backgroundColor: color }}
                      >
                        {block.label}
                      </span>
                      <div className="mt-1.5 text-base font-extrabold text-foreground">
                        {block.textEn}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </div>
      </LayoutGroup>

      {/* Myanmar Grammar Note */}
      {showMm && slide.noteMm && (
        <div className="rounded-2xl border border-border p-4 text-sm text-foreground-muted glass-pill text-mm">
          {slide.noteMm}
        </div>
      )}
    </div>
  );
}
