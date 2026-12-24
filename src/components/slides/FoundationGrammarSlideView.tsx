"use client";

import React, { useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { ArrowLeftRight, Sparkles, Volume2 } from "lucide-react";
import type { CEFRLevel, FoundationGrammarSlide } from "@/types/lesson";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

interface FoundationGrammarSlideViewProps {
  slide: FoundationGrammarSlide;
  level: CEFRLevel;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

const SOV_BLOCKS = [
  { id: "s", role: "Subject (S)", mm: "ကျွန်တော်", en: "I", color: "#f59e0b" },
  { id: "o", role: "Object (O)", mm: "လက်ဖက်ရည်", en: "tea", color: "#10b981" },
  { id: "v", role: "Verb (V)", mm: "သောက်တယ်", en: "drink", color: "#3b82f6" },
];

export function FoundationGrammarSlideView({
  slide,
  level,
  showMm,
  accentVar,
  softVar,
  borderVar,
}: FoundationGrammarSlideViewProps) {
  const [step, setStep] = useState<number>(1);
  const [orderMode, setOrderMode] = useState<"sov" | "svo">("sov");

  const isBeginnerLevel = level === "A1" || level === "A2";
  const orderedBlocks =
    orderMode === "sov"
      ? [SOV_BLOCKS[0], SOV_BLOCKS[1], SOV_BLOCKS[2]] // S - O - V
      : [SOV_BLOCKS[0], SOV_BLOCKS[2], SOV_BLOCKS[1]]; // S - V - O

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{ backgroundColor: softVar, color: accentVar }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Grammar Spotlight
          </span>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-foreground">
            {slide.ruleTitleEn}
          </h2>
          {showMm && (
            <p className="mt-0.5 text-base font-semibold text-foreground-muted text-mm">
              {slide.ruleTitleMm}
            </p>
          )}
        </div>

        {/* Step selector pills */}
        <div className="flex items-center gap-1.5 rounded-full p-1 glass-pill">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setStep(n)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                step >= n ? "text-white" : "text-foreground-muted"
              }`}
              style={step >= n ? { backgroundColor: accentVar } : undefined}
            >
              Step {n}
            </button>
          ))}
        </div>
      </div>

      {/* Step 1: Formula + Explanation */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-3 rounded-3xl border p-5 glass-pill"
        style={{ borderColor: borderVar }}
      >
        {slide.formula && (
          <div
            className="rounded-2xl px-4 py-3 text-center font-mono text-sm font-extrabold sm:text-base"
            style={{
              backgroundColor: softVar,
              color: accentVar,
              border: `1px solid ${borderVar}`,
            }}
          >
            {slide.formula}
          </div>
        )}
        <p className="text-sm leading-relaxed text-foreground sm:text-base">
          {slide.explanationEn}
        </p>
        {showMm && (
          <p className="text-sm text-foreground-muted text-mm">
            {slide.explanationMm}
          </p>
        )}
      </motion.div>

      {/* Step 2: Burmese SOV -> English SVO Block-Rearrangement Animation (A1-A2) */}
      {isBeginnerLevel && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="rounded-3xl border border-border p-5 glass-pill"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: accentVar }}
              >
                Word Order Flip ({level})
              </span>
              <h3 className="text-sm font-extrabold text-foreground">
                {orderMode === "sov"
                  ? "Burmese Order: Subject + Object + Verb (SOV)"
                  : "English Order: Subject + Verb + Object (SVO)"}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => {
                setOrderMode((prev) => (prev === "sov" ? "svo" : "sov"));
                setStep((s) => Math.max(s, 2));
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-transform hover:scale-105"
              style={{ backgroundColor: accentVar }}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>
                {orderMode === "sov" ? "Flip to English SVO" : "View Burmese SOV"}
              </span>
            </button>
          </div>

          <LayoutGroup id={`sov-svo-${slide.id}`}>
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
              {orderedBlocks.map((block) => (
                <motion.div
                  key={block.id}
                  layout
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className="rounded-2xl border p-3 text-center bg-surface-elevated"
                  style={{ borderColor: `${block.color}55` }}
                >
                  <span
                    className="inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: block.color }}
                  >
                    {block.role}
                  </span>
                  <div className="mt-2 text-base font-extrabold text-foreground sm:text-lg">
                    {orderMode === "sov" ? (
                      <span className="text-mm">{block.mm}</span>
                    ) : (
                      block.en
                    )}
                  </div>
                  {showMm && (
                    <div className="mt-0.5 text-xs text-foreground-muted">
                      {orderMode === "sov" ? block.en : <span className="text-mm">{block.mm}</span>}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </LayoutGroup>
        </motion.div>
      )}

      {/* Step 3: Spotlight Examples */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
            Examples in Context
          </span>
          {step < 3 && (
            <button
              type="button"
              onClick={() => setStep(3)}
              className="text-xs font-bold"
              style={{ color: accentVar }}
            >
              Reveal all
            </button>
          )}
        </div>
        {slide.examples.map((ex, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.06 * i }}
            className="flex items-center justify-between gap-3 rounded-2xl border border-border p-4 glass-pill"
          >
            <div>
              <p className="text-base font-bold text-foreground">{ex.en}</p>
              {showMm && (
                <p className="mt-0.5 text-sm text-foreground-muted text-mm">
                  {ex.mm}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => playAudioOrSpeech({ text: ex.en, rate: 0.9 })}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform hover:scale-105"
              style={{ backgroundColor: softVar, color: accentVar }}
              aria-label={`Play example ${i + 1}`}
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
