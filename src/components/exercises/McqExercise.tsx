"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Volume2 } from "lucide-react";
import type { McqExerciseSlide } from "@/types/lesson";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";
import { ExerciseDrawer } from "./ExerciseDrawer";

interface McqExerciseProps {
  slide: McqExerciseSlide;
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

export function McqExercise({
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
}: McqExerciseProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const lastSignal = useRef(checkSignal);

  useEffect(() => {
    onCanCheckChange(selected !== null);
  }, [selected, onCanCheckChange]);

  useEffect(() => {
    if (checkSignal !== lastSignal.current) {
      lastSignal.current = checkSignal;
      if (!checked && selected !== null) {
        onEvaluated(selected === slide.correctOptionId);
      }
    }
  }, [checkSignal, checked, selected, slide.correctOptionId, onEvaluated]);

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

      {slide.audioText && (
        <button
          type="button"
          onClick={() =>
            playAudioOrSpeech({ audioUrl: slide.audioUrl, text: slide.audioText })
          }
          className="mt-4 inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5"
          style={{ backgroundColor: accentVar }}
        >
          <Volume2 className="h-4 w-4" />
          <span>Listen to Prompt</span>
        </button>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {slide.options.map((opt) => {
          const isChosen = selected === opt.id;
          const isRight = checked && opt.id === slide.correctOptionId;
          const isWrong = checked && isChosen && opt.id !== slide.correctOptionId;

          return (
            <motion.button
              key={opt.id}
              type="button"
              disabled={checked}
              whileTap={!checked ? { scale: 0.98 } : undefined}
              animate={isWrong ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
              transition={{ duration: 0.35 }}
              onClick={() => {
                setSelected(opt.id);
                if (opt.audioText) playAudioOrSpeech({ text: opt.audioText });
              }}
              className={`group flex flex-col gap-2 rounded-2xl border p-4 text-left transition-all ${
                isRight
                  ? "border-emerald-500 bg-emerald-500/12"
                  : isWrong
                  ? "border-orange-500 bg-orange-500/12"
                  : isChosen
                  ? "shadow-sm"
                  : "glass-pill hover:-translate-y-0.5"
              }`}
              style={
                isChosen && !checked
                  ? { backgroundColor: softVar, borderColor: borderVar }
                  : undefined
              }
            >
              {opt.imageUrl && (
                <div className="h-28 w-full overflow-hidden rounded-xl">
                  <img
                    src={opt.imageUrl}
                    alt={opt.textEn}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="flex w-full items-center justify-between gap-2">
                <div>
                  <span className="text-base font-bold text-foreground">
                    {opt.textEn}
                  </span>
                  {showMm && opt.textMm && (
                    <p className="mt-0.5 text-xs text-foreground-muted text-mm">
                      {opt.textMm}
                    </p>
                  )}
                </div>
                {opt.audioText && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      playAudioOrSpeech({ text: opt.audioText });
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-foreground-muted hover:text-foreground"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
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
