"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Ear, Sparkles, Volume2 } from "lucide-react";
import type { MmPronunciationTipSlide } from "@/types/lesson";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

interface MmPronunciationTipSlideViewProps {
  slide: MmPronunciationTipSlide;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

export function MmPronunciationTipSlideView({
  slide,
  showMm,
  accentVar,
  softVar,
  borderVar,
}: MmPronunciationTipSlideViewProps) {
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);

  const handleHear = (text: string, idx: number) => {
    setPlayingIdx(idx);
    playAudioOrSpeech({
      text,
      rate: 0.84,
      onEnd: () => setPlayingIdx(null),
    });
  };

  return (
    <div className="space-y-5">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border p-5"
        style={{ backgroundColor: softVar, borderColor: borderVar }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white shadow-sm"
            style={{ backgroundColor: accentVar }}
          >
            <Ear className="h-3.5 w-3.5" />
            Myanmar Learner Sound Focus
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-extrabold dark:bg-slate-900/80"
            style={{ color: accentVar }}
          >
            <Sparkles className="h-3 w-3" />
            {slide.focusSound}
          </span>
        </div>

        <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground">
          {slide.titleEn ?? `Watch out for: ${slide.focusSound}`}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-foreground sm:text-base">
          {slide.tipEn}
        </p>
        {showMm && (
          <p className="mt-1.5 text-sm text-foreground-muted text-mm">
            {slide.tipMm}
          </p>
        )}
      </motion.div>

      <div className="grid gap-3 sm:grid-cols-2">
        {slide.examples.map((ex, idx) => {
          const active = playingIdx === idx;
          return (
            <motion.button
              key={idx}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 * idx }}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleHear(ex.text, idx)}
              className="flex flex-col items-start rounded-2xl border p-4 text-left glass-pill transition-shadow hover:shadow-md"
              style={{
                borderColor: active ? accentVar : borderVar,
                backgroundColor: active ? softVar : undefined,
              }}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-lg font-extrabold text-foreground">
                  {ex.text}
                </span>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: active ? accentVar : softVar,
                    color: active ? "#ffffff" : accentVar,
                  }}
                >
                  <Volume2 className="h-4 w-4" />
                </span>
              </div>

              <span
                className="mt-1.5 text-sm font-bold text-mm"
                style={{ color: accentVar }}
              >
                {ex.mmPhonetic}
              </span>
              {showMm && ex.noteMm && (
                <span className="mt-1 text-xs text-foreground-muted text-mm">
                  {ex.noteMm}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
