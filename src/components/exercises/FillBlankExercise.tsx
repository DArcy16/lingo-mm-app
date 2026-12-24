"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import type { FillBlankExerciseSlide } from "@/types/lesson";
import { ExerciseDrawer } from "./ExerciseDrawer";

// Lightweight Levenshtein distance for typo tolerance (B2-C2 typed mode)
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function isAnswerMatch(userInput: string, expected: string, allowTypo: boolean): boolean {
  const cleanUser = userInput.trim().toLowerCase();
  const cleanExpected = expected.trim().toLowerCase();
  if (!cleanUser) return false;
  if (cleanUser === cleanExpected) return true;
  if (!allowTypo) return false;
  const maxDist = cleanExpected.length >= 7 ? 2 : cleanExpected.length >= 4 ? 1 : 0;
  return levenshtein(cleanUser, cleanExpected) <= maxDist;
}

interface FillBlankExerciseProps {
  slide: FillBlankExerciseSlide;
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

export function FillBlankExercise({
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
}: FillBlankExerciseProps) {
  const blankCount = Math.max(1, slide.sentenceParts.length - 1);
  const [answers, setAnswers] = useState<string[]>(Array(blankCount).fill(""));
  const lastSignal = useRef(checkSignal);

  const allFilled = answers.every((a) => a.trim().length > 0);

  useEffect(() => {
    onCanCheckChange(allFilled);
  }, [allFilled, onCanCheckChange]);

  useEffect(() => {
    if (checkSignal !== lastSignal.current) {
      lastSignal.current = checkSignal;
      if (!checked && allFilled) {
        const allowTypo = slide.mode === "type";
        const ok = answers.every((ans, idx) =>
          isAnswerMatch(ans, slide.correctAnswers[idx] ?? "", allowTypo)
        );
        onEvaluated(ok);
      }
    }
  }, [checkSignal, checked, allFilled, answers, slide.mode, slide.correctAnswers, onEvaluated]);

  const setBlank = (idx: number, val: string) => {
    setAnswers((prev) => prev.map((a, i) => (i === idx ? val : a)));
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
      {showMm && slide.hintMm && (
        <p
          className="mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold text-mm"
          style={{ backgroundColor: softVar, color: accentVar }}
        >
          Hint: {slide.hintMm}
        </p>
      )}

      <motion.div
        animate={checked && !isCorrect ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="mt-6 flex flex-wrap items-center gap-2 rounded-3xl border border-border p-5 text-lg font-bold text-foreground glass-pill"
      >
        {slide.sentenceParts.map((part, idx) => (
          <React.Fragment key={idx}>
            <span>{part}</span>
            {idx < blankCount && (
              <input
                type="text"
                disabled={checked}
                value={answers[idx] ?? ""}
                onChange={(e) => setBlank(idx, e.target.value)}
                placeholder={slide.mode === "wordbank" ? "tap chip" : "type here"}
                className={`w-36 rounded-xl border-2 px-3 py-1.5 text-center text-base font-bold transition-colors focus:outline-none ${
                  checked
                    ? isAnswerMatch(
                        answers[idx] ?? "",
                        slide.correctAnswers[idx] ?? "",
                        slide.mode === "type"
                      )
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
                      : "border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-200"
                    : "bg-white/90 text-foreground dark:bg-slate-900"
                }`}
                style={!checked ? { borderColor: borderVar } : undefined}
              />
            )}
          </React.Fragment>
        ))}
      </motion.div>

      {slide.mode === "wordbank" && slide.wordBank && (
        <div className="mt-4 flex flex-wrap gap-2">
          {slide.wordBank.map((word) => (
            <motion.button
              key={word}
              type="button"
              disabled={checked}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                const emptyIdx = answers.findIndex((a) => !a.trim());
                setBlank(emptyIdx === -1 ? 0 : emptyIdx, word);
              }}
              className="rounded-xl px-4 py-2 text-sm font-bold shadow-sm transition-transform hover:-translate-y-0.5 disabled:opacity-50"
              style={{
                backgroundColor: softVar,
                color: accentVar,
                border: `1px solid ${borderVar}`,
              }}
            >
              {word}
            </motion.button>
          ))}
        </div>
      )}

      <ExerciseDrawer
        open={checked}
        isCorrect={isCorrect}
        feedbackEn={
          isCorrect
            ? slide.feedbackEn
            : `Expected: "${slide.correctAnswers.join(", ")}" — ${slide.feedbackEn}`
        }
        feedbackMm={slide.feedbackMm}
        showMm={showMm}
        willRetry={willRetry}
      />
    </div>
  );
}
