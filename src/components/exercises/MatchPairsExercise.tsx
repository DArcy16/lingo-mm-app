"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Check, Volume2 } from "lucide-react";
import type { MatchPairsExerciseSlide } from "@/types/lesson";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";
import { ExerciseDrawer } from "./ExerciseDrawer";

interface MatchPairsExerciseProps {
  slide: MatchPairsExerciseSlide;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
  checked: boolean;
  isCorrect: boolean;
  willRetry?: boolean;
  onCanCheckChange: (canCheck: boolean) => void;
  onEvaluated: (correct: boolean) => void;
}

export function MatchPairsExercise({
  slide,
  showMm,
  accentVar,
  softVar,
  borderVar,
  checked,
  isCorrect,
  willRetry,
  onCanCheckChange,
  onEvaluated,
}: MatchPairsExerciseProps) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);
  const [mistakes, setMistakes] = useState(0);

  const rightItems = useMemo(
    () => [...slide.pairs].sort((a, b) => a.rightText.localeCompare(b.rightText)),
    [slide.pairs]
  );

  useEffect(() => {
    onCanCheckChange(matchedIds.length === slide.pairs.length);
  }, [matchedIds.length, slide.pairs.length, onCanCheckChange]);

  const handleRightClick = (rightId: string) => {
    if (!selectedLeft || checked || matchedIds.includes(rightId)) return;

    if (selectedLeft === rightId) {
      const next = [...matchedIds, rightId];
      setMatchedIds(next);
      setSelectedLeft(null);
      if (next.length === slide.pairs.length) {
        onEvaluated(mistakes === 0);
      }
    } else {
      setMistakes((m) => m + 1);
      setWrongPair({ left: selectedLeft, right: rightId });
      window.setTimeout(() => {
        setWrongPair(null);
        setSelectedLeft(null);
      }, 420);
    }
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
      <p className="mt-2 text-xs font-medium text-foreground-muted">
        Matched: {matchedIds.length}/{slide.pairs.length}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
        {/* Left Column */}
        <div className="space-y-2.5">
          {slide.pairs.map((p) => {
            const matched = matchedIds.includes(p.id);
            const active = selectedLeft === p.id;
            const isShaking = wrongPair?.left === p.id;

            return (
              <motion.button
                key={`l-${p.id}`}
                type="button"
                disabled={matched || checked}
                animate={isShaking ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
                transition={{ duration: 0.32 }}
                onClick={() => {
                  setSelectedLeft(p.id);
                  if (p.audioText) playAudioOrSpeech({ text: p.audioText });
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-3.5 text-left text-sm font-bold transition-colors ${
                  matched
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"
                    : isShaking
                    ? "border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-200"
                    : active
                    ? "shadow-sm"
                    : "glass-pill text-foreground hover:-translate-y-0.5"
                }`}
                style={
                  active && !isShaking && !matched
                    ? { backgroundColor: softVar, borderColor: borderVar, color: accentVar }
                    : undefined
                }
              >
                <span>{p.leftText}</span>
                {matched ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                ) : p.audioText ? (
                  <Volume2 className="h-4 w-4 shrink-0 opacity-65" />
                ) : null}
              </motion.button>
            );
          })}
        </div>

        {/* Right Column */}
        <div className="space-y-2.5">
          {rightItems.map((p) => {
            const matched = matchedIds.includes(p.id);
            const isShaking = wrongPair?.right === p.id;

            return (
              <motion.button
                key={`r-${p.id}`}
                type="button"
                disabled={matched || !selectedLeft || checked}
                animate={isShaking ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
                transition={{ duration: 0.32 }}
                onClick={() => handleRightClick(p.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-3.5 text-left text-sm font-semibold text-mm !leading-normal transition-colors ${
                  matched
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"
                    : isShaking
                    ? "border-orange-500 bg-orange-500/15 text-orange-700 dark:text-orange-200"
                    : "glass-pill text-foreground hover:-translate-y-0.5 disabled:opacity-70"
                }`}
              >
                <span>{p.rightText}</span>
                {matched && <Check className="h-4 w-4 shrink-0 text-emerald-500" />}
              </motion.button>
            );
          })}
        </div>
      </div>

      <ExerciseDrawer
        open={checked}
        isCorrect={isCorrect}
        titleEn={isCorrect ? "All pairs matched cleanly!" : "Completed with a mistake"}
        feedbackEn={slide.feedbackEn}
        feedbackMm={slide.feedbackMm}
        showMm={showMm}
        willRetry={willRetry}
      />
    </div>
  );
}
