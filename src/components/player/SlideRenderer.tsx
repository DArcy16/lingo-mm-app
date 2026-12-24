"use client";

import React from "react";
import { motion } from "motion/react";
import {
  BookmarkPlus,
  Check,
  Volume2,
} from "lucide-react";
import type { CEFRLevel, ExerciseSlide, LessonSlide } from "@/types/lesson";
import { FoundationVocabSlideView } from "@/components/slides/FoundationVocabSlideView";
import { FoundationGrammarSlideView } from "@/components/slides/FoundationGrammarSlideView";
import { ListeningAudioSlideView } from "@/components/slides/ListeningAudioSlideView";
import { MmPronunciationTipSlideView } from "@/components/slides/MmPronunciationTipSlideView";
import { SpeakingModelSlideView } from "@/components/slides/SpeakingModelSlideView";
import { SpeakingShadowingSlideView } from "@/components/slides/SpeakingShadowingSlideView";
import { SpeakingRoleplaySlideView } from "@/components/slides/SpeakingRoleplaySlideView";
import { ReadingPassageSlideView } from "@/components/slides/ReadingPassageSlideView";
import { WritingPatternSlideView } from "@/components/slides/WritingPatternSlideView";
import {
  FillBlankExercise,
  MatchPairsExercise,
  McqExercise,
  ShortAnswerExercise,
  TrueFalseExercise,
  WordOrderExercise,
} from "@/components/exercises";
import { playAudioOrSpeech } from "./AudioUtils";

export function isExerciseSlide(slide: LessonSlide): slide is ExerciseSlide {
  return (
    slide.type === "mcq" ||
    slide.type === "fill_blank" ||
    slide.type === "word_order" ||
    slide.type === "match_pairs" ||
    slide.type === "true_false" ||
    slide.type === "short_answer"
  );
}

export interface ExerciseFeedback {
  checked: boolean;
  isCorrect: boolean;
  messageEn: string;
  messageMm: string;
}

interface SlideRendererProps {
  slide: LessonSlide;
  lessonId: string;
  level: CEFRLevel;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
  exerciseState?: ExerciseFeedback;
  checkSignal: number; // Incremented when user presses primary Check button
  willRetry?: boolean;
  onCanCheckChange: (canCheck: boolean) => void;
  onExerciseEvaluated: (isCorrect: boolean) => void;
  onSaveCheatSheet?: (items: Array<{ en: string; mm: string }>) => void;
  savedNoteDone?: boolean;
}

const staggerItem = (index: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.34, delay: Math.min(index * 0.06, 0.32), ease: "easeOut" as const },
});

export function SlideRenderer({
  slide,
  lessonId,
  level,
  showMm,
  accentVar,
  softVar,
  borderVar,
  exerciseState,
  checkSignal,
  willRetry,
  onCanCheckChange,
  onExerciseEvaluated,
  onSaveCheatSheet,
  savedNoteDone,
}: SlideRendererProps) {
  switch (slide.type) {
    case "intro":
      return (
        <div className="space-y-6">
          {slide.imageUrl && (
            <motion.div
              {...staggerItem(0)}
              className="relative h-48 overflow-hidden rounded-3xl sm:h-56"
            >
              <img
                src={slide.imageUrl}
                alt={slide.titleEn ?? "Lesson intro"}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
            </motion.div>
          )}
          <motion.div {...staggerItem(1)} className="space-y-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {slide.titleEn}
            </h2>
            {showMm && slide.titleMm && (
              <p className="text-lg font-semibold text-foreground-muted text-mm">
                {slide.titleMm}
              </p>
            )}
          </motion.div>
          <motion.div
            {...staggerItem(2)}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="rounded-2xl border border-border p-4 glass-pill">
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: accentVar }}
              >
                Scenario
              </span>
              <p className="mt-1.5 text-sm font-medium text-foreground">
                {slide.scenarioEn}
              </p>
              {showMm && (
                <p className="mt-1.5 text-sm text-foreground-muted text-mm">
                  {slide.scenarioMm}
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-border p-4 glass-pill">
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: accentVar }}
              >
                Goal
              </span>
              <p className="mt-1.5 text-sm font-medium text-foreground">
                {slide.goalEn}
              </p>
              {showMm && (
                <p className="mt-1.5 text-sm text-foreground-muted text-mm">
                  {slide.goalMm}
                </p>
              )}
            </div>
          </motion.div>
          {slide.previewWords && slide.previewWords.length > 0 && (
            <motion.div {...staggerItem(3)}>
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-foreground-muted">
                Preview Words
              </p>
              <div className="flex flex-wrap gap-2.5">
                {slide.previewWords.map((pw) => (
                  <button
                    key={pw.word}
                    type="button"
                    onClick={() => playAudioOrSpeech({ text: pw.word })}
                    className="inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm glass-pill transition-transform hover:-translate-y-0.5"
                    style={{ borderColor: borderVar }}
                  >
                    <Volume2 className="h-3.5 w-3.5" style={{ color: accentVar }} />
                    <span className="font-bold text-foreground">{pw.word}</span>
                    {showMm && (
                      <span className="text-xs text-foreground-muted text-mm !leading-normal">
                        {pw.mm}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      );

    case "foundation_vocab":
      return (
        <FoundationVocabSlideView
          slide={slide}
          lessonId={lessonId}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "foundation_grammar":
      return (
        <FoundationGrammarSlideView
          slide={slide}
          level={level}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "listening_audio":
      return (
        <ListeningAudioSlideView
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "mm_pronunciation_tip":
      return (
        <MmPronunciationTipSlideView
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "speaking_model":
      return (
        <SpeakingModelSlideView
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "speaking_shadowing":
      return (
        <SpeakingShadowingSlideView
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "speaking_roleplay":
      return (
        <SpeakingRoleplaySlideView
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "reading_passage":
      return (
        <ReadingPassageSlideView
          slide={slide}
          lessonId={lessonId}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "writing_pattern":
      return (
        <WritingPatternSlideView
          slide={slide}
          level={level}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
        />
      );

    case "recap":
      return (
        <div className="space-y-5">
          <motion.div {...staggerItem(0)} className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold text-foreground">
                {slide.titleEn ?? "Cheat Sheet Recap"}
              </h2>
              {showMm && slide.titleMm && (
                <p className="text-base text-foreground-muted text-mm">
                  {slide.titleMm}
                </p>
              )}
            </div>
            {onSaveCheatSheet && (
              <button
                type="button"
                disabled={savedNoteDone}
                onClick={() => onSaveCheatSheet(slide.cheatSheet)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold glass-pill text-foreground transition-colors hover:bg-surface-muted disabled:opacity-60"
              >
                {savedNoteDone ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5" style={{ color: accentVar }} />
                    <span>Save to Notes</span>
                  </>
                )}
              </button>
            )}
          </motion.div>
          <div className="space-y-3">
            {slide.cheatSheet.map((item, i) => (
              <motion.div
                key={i}
                {...staggerItem(i + 1)}
                className="rounded-2xl border border-border p-4 glass-pill"
              >
                <p className="text-base font-bold text-foreground">{item.en}</p>
                {showMm && (
                  <p className="mt-1 text-sm text-foreground-muted text-mm">
                    {item.mm}
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      );

    case "mcq":
      return (
        <McqExercise
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
          checked={Boolean(exerciseState?.checked)}
          isCorrect={Boolean(exerciseState?.isCorrect)}
          checkSignal={checkSignal}
          willRetry={willRetry}
          onCanCheckChange={onCanCheckChange}
          onEvaluated={onExerciseEvaluated}
        />
      );
    case "fill_blank":
      return (
        <FillBlankExercise
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
          checked={Boolean(exerciseState?.checked)}
          isCorrect={Boolean(exerciseState?.isCorrect)}
          checkSignal={checkSignal}
          willRetry={willRetry}
          onCanCheckChange={onCanCheckChange}
          onEvaluated={onExerciseEvaluated}
        />
      );
    case "word_order":
      return (
        <WordOrderExercise
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          borderVar={borderVar}
          checked={Boolean(exerciseState?.checked)}
          isCorrect={Boolean(exerciseState?.isCorrect)}
          checkSignal={checkSignal}
          willRetry={willRetry}
          onCanCheckChange={onCanCheckChange}
          onEvaluated={onExerciseEvaluated}
        />
      );
    case "match_pairs":
      return (
        <MatchPairsExercise
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
          checked={Boolean(exerciseState?.checked)}
          isCorrect={Boolean(exerciseState?.isCorrect)}
          willRetry={willRetry}
          onCanCheckChange={onCanCheckChange}
          onEvaluated={onExerciseEvaluated}
        />
      );
    case "true_false":
      return (
        <TrueFalseExercise
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          checked={Boolean(exerciseState?.checked)}
          isCorrect={Boolean(exerciseState?.isCorrect)}
          checkSignal={checkSignal}
          willRetry={willRetry}
          onCanCheckChange={onCanCheckChange}
          onEvaluated={onExerciseEvaluated}
        />
      );
    case "short_answer":
      return (
        <ShortAnswerExercise
          slide={slide}
          showMm={showMm}
          accentVar={accentVar}
          softVar={softVar}
          borderVar={borderVar}
          checked={Boolean(exerciseState?.checked)}
          isCorrect={Boolean(exerciseState?.isCorrect)}
          checkSignal={checkSignal}
          willRetry={willRetry}
          onCanCheckChange={onCanCheckChange}
          onEvaluated={onExerciseEvaluated}
        />
      );
  }
}
