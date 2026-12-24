"use client";

import React, { useEffect, useRef, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import type { WordOrderExerciseSlide } from "@/types/lesson";
import { ExerciseDrawer } from "./ExerciseDrawer";

interface WordOrderExerciseProps {
  slide: WordOrderExerciseSlide;
  showMm: boolean;
  accentVar: string;
  borderVar: string;
  checked: boolean;
  isCorrect: boolean;
  checkSignal: number;
  willRetry?: boolean;
  onCanCheckChange: (canCheck: boolean) => void;
  onEvaluated: (correct: boolean) => void;
}

export function WordOrderExercise({
  slide,
  showMm,
  accentVar,
  borderVar,
  checked,
  isCorrect,
  checkSignal,
  willRetry,
  onCanCheckChange,
  onEvaluated,
}: WordOrderExerciseProps) {
  const [placed, setPlaced] = useState<number[]>([]);
  const lastSignal = useRef(checkSignal);

  useEffect(() => {
    onCanCheckChange(placed.length === slide.scrambledWords.length);
  }, [placed.length, slide.scrambledWords.length, onCanCheckChange]);

  useEffect(() => {
    if (checkSignal !== lastSignal.current) {
      lastSignal.current = checkSignal;
      if (!checked && placed.length > 0) {
        const built = placed.map((i) => slide.scrambledWords[i]);
        const ok =
          built.length === slide.correctOrder.length &&
          built.every((w, i) => w === slide.correctOrder[i]);
        onEvaluated(ok);
      }
    }
  }, [checkSignal, checked, placed, slide.scrambledWords, slide.correctOrder, onEvaluated]);

  return (
    <LayoutGroup id={`wo-${slide.id}`}>
      <div>
        <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
          {slide.promptEn}
        </h2>
        {showMm && (
          <p
            className="mt-1.5 text-base font-semibold text-mm"
            style={{ color: accentVar }}
          >
            {slide.meaningMm}
          </p>
        )}

        {/* Target Sentence Bar */}
        <motion.div
          animate={checked && !isCorrect ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-5 flex min-h-[72px] flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-3.5 glass-pill"
          style={{ borderColor: borderVar }}
        >
          {placed.length === 0 ? (
            <span className="text-sm text-foreground-muted">
              Tap scrambled tiles below to build the sentence…
            </span>
          ) : (
            placed.map((origIdx) => (
              <motion.button
                key={`tile-${origIdx}`}
                layoutId={`tile-${slide.id}-${origIdx}`}
                type="button"
                disabled={checked}
                onClick={() =>
                  setPlaced((prev) => prev.filter((id) => id !== origIdx))
                }
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="rounded-xl px-4 py-2 text-sm font-bold text-white shadow-sm"
                style={{ backgroundColor: accentVar }}
              >
                {slide.scrambledWords[origIdx]}
              </motion.button>
            ))
          )}
        </motion.div>

        {/* Word Bank Tiles */}
        <div className="mt-4 flex flex-wrap gap-2">
          {slide.scrambledWords.map((word, origIdx) => {
            const isPlaced = placed.includes(origIdx);
            if (isPlaced) {
              return (
                <div
                  key={`placeholder-${origIdx}`}
                  className="rounded-xl border border-dashed border-border px-4 py-2 text-sm font-bold text-transparent select-none"
                >
                  {word}
                </div>
              );
            }
            return (
              <motion.button
                key={`tile-${origIdx}`}
                layoutId={`tile-${slide.id}-${origIdx}`}
                type="button"
                disabled={checked}
                onClick={() => setPlaced((prev) => [...prev, origIdx])}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="rounded-xl px-4 py-2 text-sm font-bold glass-pill text-foreground shadow-sm hover:-translate-y-0.5"
              >
                {word}
              </motion.button>
            );
          })}
        </div>

        <ExerciseDrawer
          open={checked}
          isCorrect={isCorrect}
          feedbackEn={
            isCorrect
              ? slide.feedbackEn
              : `Correct order: "${slide.correctOrder.join(" ")}" — ${slide.feedbackEn}`
          }
          feedbackMm={slide.feedbackMm}
          showMm={showMm}
          willRetry={willRetry}
        />
      </div>
    </LayoutGroup>
  );
}
