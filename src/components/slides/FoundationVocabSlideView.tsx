"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { BookmarkPlus, Check, RotateCw, Volume2 } from "lucide-react";
import type { FoundationVocabSlide, VocabCardItem } from "@/types/lesson";
import { useUserStore } from "@/store/useUserStore";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

interface FoundationVocabSlideViewProps {
  slide: FoundationVocabSlide;
  lessonId: string;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

export function FoundationVocabSlideView({
  slide,
  lessonId,
  showMm,
  accentVar,
  softVar,
  borderVar,
}: FoundationVocabSlideViewProps) {
  const { addSrsItem, progress } = useUserStore();
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveToReview = (e: React.MouseEvent, card: VocabCardItem) => {
    e.stopPropagation();
    addSrsItem({
      term: card.word,
      meaningMm: card.mm,
      exampleEn: card.exampleEn,
      lessonId,
    });
    setSavedIds((prev) => ({ ...prev, [card.id]: true }));
  };

  const isInQueue = (card: VocabCardItem) =>
    Boolean(savedIds[card.id]) ||
    progress.srsQueue.some(
      (item) => item.term.trim().toLowerCase() === card.word.trim().toLowerCase()
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: accentVar }}
          >
            Core Vocabulary · {slide.cards.length} Words
          </span>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">
            {slide.titleEn ?? "Tap any card to flip"}
          </h2>
          {showMm && slide.titleMm && (
            <p className="mt-0.5 text-sm text-foreground-muted text-mm">
              {slide.titleMm}
            </p>
          )}
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold glass-pill text-foreground-muted">
          <RotateCw className="h-3 w-3" />
          <span>3D Flip Cards</span>
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {slide.cards.map((card, idx) => {
          const flipped = Boolean(flippedIds[card.id]);
          const saved = isInQueue(card);

          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.35) }}
              style={{ perspective: 1100 }}
              className="h-[250px] w-full cursor-pointer"
              onClick={() => toggleFlip(card.id)}
            >
              <motion.div
                animate={{ rotateY: flipped ? 180 : 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                style={{ transformStyle: "preserve-3d" }}
                className="relative h-full w-full"
              >
                {/* FRONT FACE */}
                <div
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    borderColor: borderVar,
                  }}
                  className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-3xl border glass-pill"
                >
                  {card.imageUrl ? (
                    <div className="relative h-28 w-full shrink-0 overflow-hidden">
                      <img
                        src={card.imageUrl}
                        alt={card.word}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
                      <span className="absolute bottom-2 left-3 rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                        {card.partOfSpeech}
                      </span>
                    </div>
                  ) : (
                    <div
                      className="flex h-12 items-center justify-between px-4"
                      style={{ backgroundColor: softVar }}
                    >
                      <span
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: accentVar }}
                      >
                        {card.partOfSpeech}
                      </span>
                      <span className="text-[11px] font-medium text-foreground-muted">
                        Tap to flip
                      </span>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
                          {card.word}
                        </h3>
                        {card.phonetic && (
                          <p className="text-xs font-medium text-foreground-muted">
                            {card.phonetic}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playAudioOrSpeech({
                            audioUrl: card.audioUrl,
                            text: card.word,
                            rate: 0.88,
                          });
                        }}
                        aria-label={`Pronounce ${card.word}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-transform hover:scale-105"
                        style={{ backgroundColor: softVar, color: accentVar }}
                      >
                        <Volume2 className="h-4.5 w-4.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 text-[11px] font-semibold text-foreground-muted">
                      <span>Tap card for Burmese & example</span>
                      <RotateCw className="h-3.5 w-3.5 opacity-70" />
                    </div>
                  </div>
                </div>

                {/* BACK FACE */}
                <div
                  style={{
                    backfaceVisibility: "hidden",
                    WebkitBackfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                    borderColor: borderVar,
                    backgroundColor: softVar,
                  }}
                  className="absolute inset-0 flex flex-col justify-between rounded-3xl border p-5 backdrop-blur-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="text-[11px] font-bold uppercase tracking-wider"
                          style={{ color: accentVar }}
                        >
                          {card.word} · {card.partOfSpeech}
                        </span>
                        <p className="mt-1 text-xl font-extrabold text-foreground text-mm">
                          {card.mm}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playAudioOrSpeech({
                            audioUrl: card.audioUrl,
                            text: card.exampleEn,
                            rate: 0.88,
                          });
                        }}
                        aria-label={`Listen to example for ${card.word}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-foreground shadow-sm dark:bg-slate-900/80"
                      >
                        <Volume2 className="h-4 w-4" style={{ color: accentVar }} />
                      </button>
                    </div>

                    <div className="mt-3 rounded-2xl bg-white/75 p-3 text-sm dark:bg-slate-900/70">
                      <p className="font-semibold text-foreground">
                        {card.exampleEn}
                      </p>
                      {showMm && (
                        <p className="mt-1 text-xs text-foreground-muted text-mm">
                          {card.exampleMm}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={(e) => handleSaveToReview(e, card)}
                      disabled={saved}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all bg-white/90 text-foreground shadow-sm hover:-translate-y-0.5 disabled:opacity-75 dark:bg-slate-900/85"
                    >
                      {saved ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Saved to Review</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus
                            className="h-3.5 w-3.5"
                            style={{ color: accentVar }}
                          />
                          <span>Save to Review</span>
                        </>
                      )}
                    </button>
                    <span className="text-[11px] font-semibold text-foreground-muted">
                      Flip back
                    </span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
