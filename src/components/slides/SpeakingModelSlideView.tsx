"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Mic, Volume2 } from "lucide-react";
import type { SpeakingModelSlide } from "@/types/lesson";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

interface SpeakingModelSlideViewProps {
  slide: SpeakingModelSlide;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

export function SpeakingModelSlideView({
  slide,
  showMm,
  accentVar,
  softVar,
  borderVar,
}: SpeakingModelSlideViewProps) {
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<0.75 | 1>(1);

  const handlePlay = (playRate: 0.75 | 1) => {
    setRate(playRate);
    setPlaying(true);
    playAudioOrSpeech({
      audioUrl: slide.audioUrl,
      text: slide.targetPhrase,
      rate: playRate,
      onEnd: () => setPlaying(false),
    });
  };

  return (
    <div className="space-y-6 text-center">
      <div>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
          style={{ backgroundColor: softVar, color: accentVar }}
        >
          <Mic className="h-3.5 w-3.5" />
          Speaking Model & Rhythm
        </span>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          &ldquo;{slide.targetPhrase}&rdquo;
        </h2>
      </div>

      {/* Animated Syllable Stress Visualizer */}
      <div className="mx-auto max-w-2xl rounded-3xl border border-border p-6 glass-pill">
        <p className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
          Syllable Stress Visualizer (Tall = Stressed)
        </p>

        <div className="mt-5 flex flex-wrap items-end justify-center gap-2.5">
          {slide.syllables.map((sy, idx) => (
            <motion.div
              key={idx}
              animate={
                playing
                  ? {
                      y: sy.stressed ? [0, -10, 0] : [0, -3, 0],
                      scale: sy.stressed ? [1, 1.12, 1] : [1, 1.02, 1],
                    }
                  : { y: 0, scale: 1 }
              }
              transition={{
                duration: 0.55,
                delay: idx * 0.14,
                ease: "easeInOut",
              }}
              className="flex flex-col items-center gap-1.5"
            >
              <span
                className={`rounded-2xl px-4 font-extrabold transition-all ${
                  sy.stressed
                    ? "py-3 text-lg text-white shadow-md"
                    : "py-2 text-sm glass-card text-foreground-muted"
                }`}
                style={
                  sy.stressed
                    ? { backgroundColor: accentVar }
                    : { borderColor: borderVar }
                }
              >
                {sy.text}
              </span>
              <span
                className="h-1.5 rounded-full"
                style={{
                  width: sy.stressed ? "26px" : "10px",
                  backgroundColor: sy.stressed ? accentVar : "var(--border-subtle)",
                }}
              />
            </motion.div>
          ))}
        </div>

        {/* Native Audio Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => handlePlay(1)}
            className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5"
            style={{ backgroundColor: accentVar }}
          >
            <Volume2 className="h-4 w-4" />
            <span>Native Speed (1x)</span>
          </button>
          <button
            type="button"
            onClick={() => handlePlay(0.75)}
            className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold glass-card text-foreground transition-transform hover:-translate-y-0.5 ${
              rate === 0.75 && playing ? "ring-2" : ""
            }`}
          >
            <Volume2 className="h-4 w-4" style={{ color: accentVar }} />
            <span>Slow (0.75x)</span>
          </button>
        </div>
      </div>

      {/* Myanmar Phonetic Guide + Meaning */}
      {showMm && (
        <div
          className="mx-auto max-w-xl rounded-2xl border p-4"
          style={{ backgroundColor: softVar, borderColor: borderVar }}
        >
          <p className="text-lg font-extrabold text-mm" style={{ color: accentVar }}>
            {slide.mmPhonetic}
          </p>
          <p className="mt-1 text-base font-semibold text-foreground text-mm">
            {slide.meaningMm}
          </p>
          {slide.usageTipMm && (
            <p className="mt-1.5 text-xs text-foreground-muted text-mm">
              {slide.usageTipMm}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
