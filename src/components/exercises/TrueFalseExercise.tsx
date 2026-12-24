"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Lightbulb } from "lucide-react";
import type { TrueFalseExerciseSlide } from "@/types/lesson";
import { ExerciseDrawer } from "./ExerciseDrawer";

interface TrueFalseExerciseProps {
  slide: TrueFalseExerciseSlide;
  showMm: boolean;
  accentVar: string;
  checked: boolean;
  isCorrect: boolean;
  checkSignal: number;
  willRetry?: boolean;
  onCanCheckChange: (canCheck: boolean) => void;
  onEvaluated: (correct: boolean) => void;
}

export function TrueFalseExercise({
  slide,
  showMm,
  accentVar,
  checked,
  isCorrect,
  checkSignal,
  willRetry,
  onCanCheckChange,
  onEvaluated,
}: TrueFalseExerciseProps) {
  const [choice, setChoice] = useState<boolean | null>(null);
  const lastSignal = useRef(checkSignal);

  useEffect(() => {
    onCanCheckChange(choice !== null);
  }, [choice, onCanCheckChange]);

  useEffect(() => {
    if (checkSignal !== lastSignal.current) {
      lastSignal.current = checkSignal;
      if (!checked && choice !== null) {
        onEvaluated(choice === slide.correctAnswer);
      }
    }
  }, [checkSignal, checked, choice, slide.correctAnswer, onEvaluated]);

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

      {/* Statement Card */}
      <motion.div
        animate={checked && !isCorrect ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="mt-5 rounded-3xl border border-border p-6 text-center glass-pill"
      >
        <p className="text-xl font-extrabold text-foreground sm:text-2xl">
          &ldquo;{slide.statementEn}&rdquo;
        </p>
        {showMm && slide.statementMm && (
          <p className="mt-2 text-base text-foreground-muted text-mm">
            {slide.statementMm}
          </p>
        )}
      </motion.div>

      {/* Large True / False Buttons */}
      <div className="mt-5 grid grid-cols-2 gap-3.5">
        {([true, false] as const).map((val) => {
          const active = choice === val;
          const isAnswer = checked && val === slide.correctAnswer;
          const isWrongPick = checked && active && val !== slide.correctAnswer;

          return (
            <motion.button
              key={String(val)}
              type="button"
              disabled={checked}
              whileTap={!checked ? { scale: 0.97 } : undefined}
              onClick={() => setChoice(val)}
              className={`rounded-2xl border-2 py-4 text-lg font-extrabold transition-all ${
                isAnswer
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : isWrongPick
                  ? "border-orange-500 bg-orange-500 text-white"
                  : active
                  ? "text-white shadow-md"
                  : "glass-pill text-foreground hover:-translate-y-0.5"
              }`}
              style={
                active && !checked
                  ? { backgroundColor: accentVar, borderColor: accentVar }
                  : undefined
              }
            >
              {val ? "True" : "False"}
            </motion.button>
          );
        })}
      </div>

      {/* Instant "Why?" Proof Highlight Drawer */}
      <ExerciseDrawer
        open={checked}
        isCorrect={isCorrect}
        titleEn={
          isCorrect
            ? `Correct — Answer is ${slide.correctAnswer ? "True" : "False"}`
            : `Answer is ${slide.correctAnswer ? "True" : "False"}`
        }
        feedbackEn={slide.feedbackEn}
        feedbackMm={slide.feedbackMm}
        showMm={showMm}
        willRetry={willRetry}
      >
        {slide.excerptEn && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-white/60 p-3 text-xs font-medium text-foreground dark:bg-slate-900/60">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              <strong>Why?</strong> &ldquo;{slide.excerptEn}&rdquo;
            </span>
          </div>
        )}
      </ExerciseDrawer>
    </div>
  );
}
