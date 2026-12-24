"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BookmarkPlus,
  BookOpen,
  Check,
  Mail,
  MessageCircle,
  Newspaper,
  Signpost,
  UtensilsCrossed,
  Volume2,
  X,
} from "lucide-react";
import type { GlossaryTerm, ReadingPassageSlide } from "@/types/lesson";
import { useUserStore } from "@/store/useUserStore";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

interface ReadingPassageSlideViewProps {
  slide: ReadingPassageSlide;
  lessonId: string;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

const FORMAT_META = {
  chat: { label: "Chat Message", icon: MessageCircle },
  menu: { label: "Cafe / Menu", icon: UtensilsCrossed },
  email: { label: "Email", icon: Mail },
  article: { label: "Magazine Article", icon: Newspaper },
  sign: { label: "Notice / Sign", icon: Signpost },
} as const;

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function ReadingPassageSlideView({
  slide,
  lessonId,
  showMm,
  accentVar,
  softVar,
  borderVar,
}: ReadingPassageSlideViewProps) {
  const { addSrsItem, progress } = useUserStore();
  const [selectedTerm, setSelectedTerm] = useState<GlossaryTerm | null>(null);
  const [savedWords, setSavedWords] = useState<Record<string, boolean>>({});

  const formatMeta = FORMAT_META[slide.format] ?? {
    label: "Reading",
    icon: BookOpen,
  };
  const FormatIcon = formatMeta.icon;

  // Build regex to highlight every glossary word inline inside paragraphs
  const glossaryMap = useMemo(() => {
    const map = new Map<string, GlossaryTerm>();
    slide.glossary.forEach((g) => map.set(g.word.toLowerCase(), g));
    return map;
  }, [slide.glossary]);

  const highlightRegex = useMemo(() => {
    if (slide.glossary.length === 0) return null;
    const sorted = [...slide.glossary]
      .map((g) => escapeRegex(g.word))
      .sort((a, b) => b.length - a.length);
    return new RegExp(`\\b(${sorted.join("|")})\\b`, "gi");
  }, [slide.glossary]);

  const isSaved = (word: string) =>
    Boolean(savedWords[word.toLowerCase()]) ||
    progress.srsQueue.some(
      (i) => i.term.trim().toLowerCase() === word.trim().toLowerCase()
    );

  const handleSaveTerm = (term: GlossaryTerm) => {
    addSrsItem({
      term: term.word,
      meaningMm: term.mm,
      lessonId,
    });
    setSavedWords((prev) => ({ ...prev, [term.word.toLowerCase()]: true }));
  };

  const renderInteractiveText = (text: string) => {
    if (!highlightRegex) return text;
    const parts = text.split(highlightRegex);
    return parts.map((part, i) => {
      const term = glossaryMap.get(part.toLowerCase());
      if (!term) return <React.Fragment key={i}>{part}</React.Fragment>;
      const active = selectedTerm?.word.toLowerCase() === term.word.toLowerCase();
      return (
        <button
          key={i}
          type="button"
          onClick={() => {
            setSelectedTerm(term);
            playAudioOrSpeech({ text: term.word, rate: 0.88 });
          }}
          className="mx-0.5 inline rounded-lg px-1.5 py-0.5 font-bold underline decoration-dotted underline-offset-4 transition-colors"
          style={{
            backgroundColor: active ? accentVar : softVar,
            color: active ? "#ffffff" : accentVar,
          }}
        >
          {part}
        </button>
      );
    });
  };

  return (
    <div className="relative space-y-5">
      {/* Magazine / Adaptive Format Card */}
      <div
        className="overflow-hidden rounded-3xl border glass-pill"
        style={{ borderColor: borderVar }}
      >
        {/* Optional Illustrated Banner */}
        {slide.imageUrl && (
          <div className="relative h-44 w-full overflow-hidden sm:h-52">
            <img
              src={slide.imageUrl}
              alt={slide.titleEn ?? "Reading illustration"}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
            <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-2 text-white">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md">
                  <FormatIcon className="h-3.5 w-3.5" />
                  {formatMeta.label}
                </span>
                {slide.titleEn && (
                  <h2 className="mt-1.5 text-xl font-extrabold sm:text-2xl">
                    {slide.titleEn}
                  </h2>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Format-Specific Header Frame (when no imageUrl or for email/chat/menu chrome) */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5 ${
            slide.format === "menu"
              ? "bg-amber-500/10"
              : slide.format === "email"
              ? "bg-surface-muted"
              : slide.format === "chat"
              ? "bg-emerald-500/10"
              : ""
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ backgroundColor: softVar, color: accentVar }}
            >
              <FormatIcon className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                {slide.senderOrAuthor
                  ? slide.format === "email"
                    ? `From: ${slide.senderOrAuthor}`
                    : slide.senderOrAuthor
                  : formatMeta.label}
              </div>
              {!slide.imageUrl && slide.titleEn && (
                <div className="text-sm font-bold text-foreground-muted">
                  {slide.titleEn}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              playAudioOrSpeech({
                text: slide.paragraphs.map((p) => p.en).join(" "),
                rate: 0.9,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white shadow-sm"
            style={{ backgroundColor: accentVar }}
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Read Aloud</span>
          </button>
        </div>

        {/* Format-Adapted Passage Body */}
        <div className="p-5 sm:p-6">
          {slide.format === "chat" ? (
            <div className="space-y-3">
              {slide.paragraphs.map((p, idx) => (
                <div
                  key={idx}
                  className={`max-w-[90%] rounded-2xl p-4 ${
                    idx % 2 === 0
                      ? "mr-auto rounded-tl-sm bg-surface-elevated border border-border"
                      : "ml-auto rounded-tr-sm border"
                  }`}
                  style={
                    idx % 2 === 1
                      ? { backgroundColor: softVar, borderColor: borderVar }
                      : undefined
                  }
                >
                  <p className="text-base leading-relaxed text-foreground">
                    {renderInteractiveText(p.en)}
                  </p>
                  {showMm && (
                    <p className="mt-1.5 text-xs text-foreground-muted text-mm">
                      {p.mm}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : slide.format === "menu" ? (
            <div className="divide-y divide-dashed divide-border rounded-2xl border border-dashed border-border p-4 bg-surface-elevated">
              {slide.paragraphs.map((p, idx) => (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-base font-semibold leading-relaxed text-foreground">
                    {renderInteractiveText(p.en)}
                  </p>
                  {showMm && (
                    <p className="mt-1 text-xs text-foreground-muted text-mm">
                      {p.mm}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {slide.paragraphs.map((p, idx) => (
                <div
                  key={idx}
                  className={
                    slide.format === "article" && idx === 0
                      ? "border-l-4 pl-4"
                      : ""
                  }
                  style={
                    slide.format === "article" && idx === 0
                      ? { borderColor: accentVar }
                      : undefined
                  }
                >
                  <p className="text-base leading-relaxed text-foreground sm:text-[17px]">
                    {renderInteractiveText(p.en)}
                  </p>
                  {showMm && (
                    <p className="mt-1.5 text-sm text-foreground-muted text-mm">
                      {p.mm}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Glossary Chips */}
      {slide.glossary.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
            Key Words (Tap any):
          </span>
          {slide.glossary.map((term) => {
            const active =
              selectedTerm?.word.toLowerCase() === term.word.toLowerCase();
            return (
              <button
                key={term.word}
                type="button"
                onClick={() => {
                  setSelectedTerm(term);
                  playAudioOrSpeech({ text: term.word, rate: 0.88 });
                }}
                className="rounded-full px-3 py-1 text-xs font-bold transition-all"
                style={{
                  backgroundColor: active ? accentVar : softVar,
                  color: active ? "#ffffff" : accentVar,
                  border: `1px solid ${borderVar}`,
                }}
              >
                {term.word}
              </button>
            );
          })}
        </div>
      )}

      {/* Floating Word Translation Popover */}
      <AnimatePresence>
        {selectedTerm && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            className="rounded-3xl border p-5 glass-card shadow-2xl"
            style={{ borderColor: borderVar }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="text-xl font-extrabold text-foreground">
                    {selectedTerm.word}
                  </h3>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: softVar, color: accentVar }}
                  >
                    {selectedTerm.partOfSpeech}
                  </span>
                  {selectedTerm.phonetic && (
                    <span className="text-xs text-foreground-muted">
                      {selectedTerm.phonetic}
                    </span>
                  )}
                </div>
                <p
                  className="mt-2 text-lg font-bold text-mm"
                  style={{ color: accentVar }}
                >
                  {selectedTerm.mm}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTerm(null)}
                aria-label="Close word popover"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full glass-pill text-foreground-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  playAudioOrSpeech({ text: selectedTerm.word, rate: 0.85 })
                }
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-sm"
                style={{ backgroundColor: accentVar }}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Listen</span>
              </button>

              <button
                type="button"
                disabled={isSaved(selectedTerm.word)}
                onClick={() => handleSaveTerm(selectedTerm)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold glass-pill text-foreground transition-colors hover:bg-surface-muted disabled:opacity-75"
              >
                {isSaved(selectedTerm.word) ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span>Saved to SRS</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus
                      className="h-3.5 w-3.5"
                      style={{ color: accentVar }}
                    />
                    <span>Save to SRS</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
