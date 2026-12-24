"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Eye, EyeOff } from "lucide-react";
import type { ShortAnswerExerciseSlide } from "@/types/lesson";
import { ExerciseDrawer } from "./ExerciseDrawer";

interface ShortAnswerExerciseProps {
  slide: ShortAnswerExerciseSlide;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
  checked: boolean;
  isCorrect: boolean;
  checkSignal: number;
  willRetry?: boolean;
  onCanCheckChange: (canCheck: boolean) => void;
  onEvaluated: (correct: boolean) => void;
}

export function ShortAnswerExercise({
  slide,
  showMm,
  accentVar,
  softVar,
  borderVar,
  checked,
  isCorrect,
  checkSignal,
  willRetry,
  onCanCheckChange,
  onEvaluated,
}: ShortAnswerExerciseProps) {
  const [text, setText] = useState("");
  const [selfChecked, setSelfChecked] = useState<number[]>([]);
  const [revealModel, setRevealModel] = useState(false);
  const lastSignal = useRef(checkSignal);

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const minWords = slide.minWords ?? 2;

  useEffect(() => {
    onCanCheckChange(wordCount > 0);
  }, [wordCount, onCanCheckChange]);

  useEffect(() => {
    if (checkSignal !== lastSignal.current) {
      lastSignal.current = checkSignal;
      if (!checked && wordCount > 0) {
        const keywords = slide.requiredKeywords ?? [];
        const lower = text.toLowerCase();
        const hitsAllKeywords =
          keywords.length === 0 ||
          keywords.every((kw) => lower.includes(kw.toLowerCase()));
        const passed = wordCount >= minWords && hitsAllKeywords;
        onEvaluated(passed);
        setRevealModel(true);
      }
    }
  }, [checkSignal, checked, wordCount, minWords, text, slide.requiredKeywords, onEvaluated]);

  const toggleSelfItem = (idx: number) => {
    setSelfChecked((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  return (
    <div>
      <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
        {slide.promptEn}
      </h2>
      {showMm && (
        <p className="mt-1 text-sm text-foreground-muted text-mm">
          {slide.promptMm}
        </p>
      )}

      {/* Live Keyword Checker */}
      {slide.requiredKeywords && slide.requiredKeywords.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
            Keywords:
          </span>
          {slide.requiredKeywords.map((kw) => {
            const hit = text.toLowerCase().includes(kw.toLowerCase());
            return (
              <span
                key={kw}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: hit ? "#10b981" : softVar,
                  color: hit ? "#ffffff" : accentVar,
                  border: `1px solid ${hit ? "#10b981" : borderVar}`,
                }}
              >
                {hit && <Check className="h-3 w-3" />}
                {kw}
              </span>
            );
          })}
        </div>
      )}

      {/* Textarea + live word counter */}
      <textarea
        rows={4}
        disabled={checked}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={slide.placeholderEn ?? "Write your answer in English..."}
        className="mt-4 w-full rounded-2xl border border-border bg-white/90 p-4 text-sm text-foreground focus:outline-none focus:ring-2 dark:bg-slate-900"
        style={{ borderColor: borderVar }}
      />
      <div className="mt-1.5 flex items-center justify-between text-xs text-foreground-muted">
        <span>Minimum {minWords} words</span>
        <span className={wordCount >= minWords ? "font-bold text-emerald-500" : ""}>
          {wordCount} {wordCount === 1 ? "word" : "words"}
        </span>
      </div>

      {/* Self-Check Checklist */}
      {slide.selfCheckItems.length > 0 && (
        <div className="mt-4 rounded-2xl border border-border p-4 glass-pill">
          <p className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
            Self-Check Checklist
          </p>
          <div className="mt-2.5 space-y-2">
            {slide.selfCheckItems.map((item, idx) => {
              const done = selfChecked.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleSelfItem(idx)}
                  className="flex w-full items-start gap-2.5 text-left text-sm"
                >
                  <span
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border ${
                      done
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-border bg-surface-elevated"
                    }`}
                  >
                    {done && <Check className="h-3 w-3" />}
                  </span>
                  <span>
                    <span className="font-medium text-foreground">{item.en}</span>
                    {showMm && (
                      <span className="block text-xs text-foreground-muted text-mm">
                        {item.mm}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Reveal Model Answer Drawer */}
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setRevealModel((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold glass-pill text-foreground transition-colors hover:bg-surface-muted"
        >
          {revealModel ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{revealModel ? "Hide Model Answer" : "Reveal Model Answer"}</span>
        </button>

        <AnimatePresence>
          {revealModel && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div
                className="mt-3 rounded-2xl border p-4 text-sm"
                style={{ backgroundColor: softVar, borderColor: borderVar }}
              >
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accentVar }}>
                  Model Answer Comparison
                </p>
                <p className="mt-1.5 font-bold text-foreground">
                  {slide.modelAnswerEn}
                </p>
                {showMm && (
                  <p className="mt-1 text-foreground-muted text-mm">
                    {slide.modelAnswerMm}
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ExerciseDrawer
        open={checked}
        isCorrect={isCorrect}
        feedbackEn={slide.feedbackEn}
        feedbackMm={slide.feedbackMm}
        showMm={showMm}
        willRetry={willRetry}
      />
    </div>
  );
}
