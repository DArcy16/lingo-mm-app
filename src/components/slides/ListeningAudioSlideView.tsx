"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Eye,
  EyeOff,
  Gauge,
  Headphones,
  Languages,
  Pause,
  Play,
  Square,
  Users,
  Volume2,
} from "lucide-react";
import type { ListeningAudioSlide } from "@/types/lesson";
import { stopPlayback } from "@/components/player/AudioUtils";
import {
  buildSpeakerVoiceMap,
  playDialogue,
  speakDialogueLine,
  type DialoguePlaybackController,
  type SpeakerVoiceAssignment,
} from "@/lib/speech";

interface ListeningAudioSlideViewProps {
  slide: ListeningAudioSlide;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

const BAR_HEIGHTS = [12, 26, 18, 30, 14, 24, 28, 16, 22, 14];
const SPEED_OPTIONS = [0.85, 1, 1.1] as const;
type SpeedOption = (typeof SPEED_OPTIONS)[number];

interface SpeakerTheme {
  label: string;
  accentHex: string;
  badgeClass: string;
  activeBorder: string;
  activeBg: string;
  dotClass: string;
}

// Distinct accent palettes: Speaker 1 = Deep Teal, Speaker 2 = Electric Turquoise,
// Speaker 3 = Amber/Coral, Speaker 4 = Indigo (+ extras for 5+ speakers)
const SPEAKER_THEMES: SpeakerTheme[] = [
  {
    label: "Deep Teal",
    accentHex: "#006D77",
    badgeClass:
      "border-[#006D77]/45 bg-[#006D77]/15 text-[#006D77] dark:border-[#2EC4B6]/45 dark:bg-[#006D77]/35 dark:text-[#7CE8DF]",
    activeBorder: "rgba(0, 109, 119, 0.55)",
    activeBg: "rgba(0, 109, 119, 0.11)",
    dotClass: "bg-[#006D77] dark:bg-[#2EC4B6]",
  },
  {
    label: "Electric Turquoise",
    accentHex: "#00B4D8",
    badgeClass:
      "border-[#00B4D8]/45 bg-[#00B4D8]/15 text-[#007799] dark:border-[#00B4D8]/45 dark:bg-[#00B4D8]/25 dark:text-[#7CE8FF]",
    activeBorder: "rgba(0, 180, 216, 0.55)",
    activeBg: "rgba(0, 180, 216, 0.12)",
    dotClass: "bg-[#00B4D8]",
  },
  {
    label: "Amber Coral",
    accentHex: "#EA580C",
    badgeClass:
      "border-amber-500/45 bg-amber-500/15 text-amber-800 dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-200",
    activeBorder: "rgba(234, 88, 12, 0.5)",
    activeBg: "rgba(245, 158, 11, 0.12)",
    dotClass: "bg-amber-500",
  },
  {
    label: "Indigo",
    accentHex: "#4F46E5",
    badgeClass:
      "border-indigo-500/45 bg-indigo-500/15 text-indigo-700 dark:border-indigo-400/45 dark:bg-indigo-500/25 dark:text-indigo-200",
    activeBorder: "rgba(79, 70, 229, 0.5)",
    activeBg: "rgba(79, 70, 229, 0.11)",
    dotClass: "bg-indigo-500",
  },
  {
    label: "Emerald",
    accentHex: "#059669",
    badgeClass:
      "border-emerald-500/45 bg-emerald-500/15 text-emerald-800 dark:border-emerald-400/45 dark:bg-emerald-500/20 dark:text-emerald-200",
    activeBorder: "rgba(5, 150, 105, 0.5)",
    activeBg: "rgba(16, 185, 129, 0.11)",
    dotClass: "bg-emerald-500",
  },
  {
    label: "Rose",
    accentHex: "#E11D48",
    badgeClass:
      "border-rose-500/45 bg-rose-500/15 text-rose-700 dark:border-rose-400/45 dark:bg-rose-500/20 dark:text-rose-200",
    activeBorder: "rgba(225, 29, 72, 0.5)",
    activeBg: "rgba(244, 63, 94, 0.11)",
    dotClass: "bg-rose-500",
  },
];

function getInitialSpeed(speechRate?: number): SpeedOption {
  if (!speechRate) return 1;
  if (speechRate <= 0.92) return 0.85;
  if (speechRate >= 1.05) return 1.1;
  return 1;
}

function getInitials(speaker: string): string {
  const parts = speaker.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function ActiveSpeakerWaveform({ color }: { color: string }) {
  return (
    <span
      aria-label="Currently speaking"
      className="inline-flex h-4 items-end gap-0.5 px-1"
    >
      {[0, 1, 2].map((bar) => (
        <motion.span
          key={bar}
          animate={{ height: ["4px", "14px", "6px", "12px", "4px"] }}
          transition={{
            duration: 0.7 + bar * 0.15,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="w-1 rounded-full"
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  );
}

export function ListeningAudioSlideView({
  slide,
  showMm: initialShowMm,
  accentVar,
  softVar,
  borderVar,
}: ListeningAudioSlideViewProps) {
  const [speed, setSpeed] = useState<SpeedOption>(() =>
    getInitialSpeed(slide.speechRate)
  );
  const [playbackState, setPlaybackState] = useState<
    "idle" | "playing" | "paused"
  >("idle");
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const [transcriptOpen, setTranscriptOpen] = useState(
    slide.mode === "guided_listen"
  );
  const [showLineMm, setShowLineMm] = useState(initialShowMm);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const dialogueControllerRef = useRef<DialoguePlaybackController | null>(null);
  const voiceMapRef = useRef<Map<string, SpeakerVoiceAssignment> | null>(null);
  const lineRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cancelledRef = useRef(false);

  // Extract unique speakers in order of appearance and assign distinct color themes
  const { uniqueSpeakers, speakerIndexMap } = useMemo(() => {
    const speakers: Array<{ key: string; name: string; theme: SpeakerTheme }> = [];
    const idxMap = new Map<string, number>();

    for (const line of slide.transcript) {
      const name = (line.speaker || "Speaker").trim();
      const key = name.toLowerCase();
      if (!idxMap.has(key)) {
        const idx = speakers.length;
        idxMap.set(key, idx);
        speakers.push({
          key,
          name,
          theme: SPEAKER_THEMES[idx % SPEAKER_THEMES.length],
        });
      }
    }

    return { uniqueSpeakers: speakers, speakerIndexMap: idxMap };
  }, [slide.transcript]);

  useEffect(() => {
    setShowLineMm(initialShowMm);
  }, [initialShowMm]);

  // Pre-build the voice map and reset playback cleanly whenever the slide changes or unmounts
  useEffect(() => {
    cancelledRef.current = false;
    setSpeed(getInitialSpeed(slide.speechRate));
    setTranscriptOpen(slide.mode === "guided_listen");
    setPlaybackState("idle");
    setActiveLineIdx(-1);

    void buildSpeakerVoiceMap(slide.transcript).then((map) => {
      if (!cancelledRef.current) {
        voiceMapRef.current = map;
      }
    });

    return () => {
      cancelledRef.current = true;
      dialogueControllerRef.current?.stop();
      dialogueControllerRef.current = null;
      stopPlayback();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [slide.id, slide.mode, slide.speechRate, slide.transcript]);

  // Smoothly auto-scroll to keep the currently speaking line in view
  useEffect(() => {
    if (activeLineIdx >= 0 && transcriptOpen) {
      const el = lineRefs.current[activeLineIdx];
      el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeLineIdx, transcriptOpen]);

  const stopAll = () => {
    cancelledRef.current = true;
    dialogueControllerRef.current?.stop();
    dialogueControllerRef.current = null;
    stopPlayback();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlaybackState("idle");
    setActiveLineIdx(-1);
  };

  const startSpeechDialogue = (rateVal: number) => {
    cancelledRef.current = false;
    setPlaybackState("playing");

    const controller = playDialogue(slide.transcript, {
      baseRate: rateVal,
      pauseBetweenMs: 350,
      onLineStart: (idx) => {
        if (!cancelledRef.current) {
          setActiveLineIdx(idx);
        }
      },
      onComplete: () => {
        if (!cancelledRef.current) {
          dialogueControllerRef.current = null;
          setPlaybackState("idle");
          setActiveLineIdx(-1);
        }
      },
      onError: () => {
        if (!cancelledRef.current) {
          dialogueControllerRef.current = null;
          setPlaybackState("idle");
          setActiveLineIdx(-1);
        }
      },
    });

    dialogueControllerRef.current = controller;
  };

  const handleTogglePlayPause = () => {
    // Pause active playback
    if (playbackState === "playing") {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setPlaybackState("paused");
        return;
      }
      if (dialogueControllerRef.current) {
        dialogueControllerRef.current.pause();
        setPlaybackState("paused");
        return;
      }
      stopAll();
      return;
    }

    // Resume paused playback
    if (playbackState === "paused") {
      if (audioRef.current && audioRef.current.paused && audioRef.current.currentTime > 0) {
        void audioRef.current.play();
        setPlaybackState("playing");
        return;
      }
      if (dialogueControllerRef.current) {
        dialogueControllerRef.current.resume();
        setPlaybackState("playing");
        return;
      }
    }

    // Start fresh playback
    stopAll();
    cancelledRef.current = false;

    if (slide.audioUrl) {
      try {
        const audio = new Audio(slide.audioUrl);
        audio.playbackRate = speed;
        audio.ontimeupdate = () => {
          const t = audio.currentTime;
          let found = 0;
          slide.transcript.forEach((line, idx) => {
            if (line.startSec !== undefined && t >= line.startSec) {
              found = idx;
            }
          });
          setActiveLineIdx(found);
        };
        audio.onended = () => {
          setPlaybackState("idle");
          setActiveLineIdx(-1);
        };
        audio.onerror = () => {
          startSpeechDialogue(speed);
        };
        audioRef.current = audio;
        setPlaybackState("playing");
        void audio.play().catch(() => {
          startSpeechDialogue(speed);
        });
        return;
      } catch {
        // Fallback to multi-speaker Web Speech API
      }
    }

    startSpeechDialogue(speed);
  };

  const handleSpeedChange = (val: SpeedOption) => {
    setSpeed(val);
    if (audioRef.current) {
      audioRef.current.playbackRate = val;
    }
    if (dialogueControllerRef.current) {
      dialogueControllerRef.current.setRate(val);
    }
  };

  const handlePlaySingleLine = (idx: number) => {
    stopAll();
    cancelledRef.current = false;
    setPlaybackState("playing");
    setActiveLineIdx(idx);

    void speakDialogueLine(slide.transcript, idx, {
      baseRate: speed,
      voiceMap: voiceMapRef.current ?? undefined,
      onEnd: () => {
        if (!cancelledRef.current) {
          setPlaybackState("idle");
          setActiveLineIdx(-1);
        }
      },
      onError: () => {
        if (!cancelledRef.current) {
          setPlaybackState("idle");
          setActiveLineIdx(-1);
        }
      },
    });
  };

  const isPlaying = playbackState === "playing";
  const isPaused = playbackState === "paused";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{ backgroundColor: softVar, color: accentVar }}
          >
            <Headphones className="h-3.5 w-3.5" />
            {slide.mode === "first_listen" ? "First Listen" : "Guided Listen"}
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">
            {slide.titleEn ?? "Listen carefully"}
          </h2>
          {initialShowMm && slide.titleMm && (
            <p className="text-sm text-foreground-muted text-mm">
              {slide.titleMm}
            </p>
          )}
        </div>

        {/* Speed Toggle (0.85x / 1x / 1.1x) */}
        <div className="flex items-center gap-1 rounded-full p-1 glass-pill">
          <Gauge className="ml-2 h-3.5 w-3.5 text-foreground-muted" />
          {SPEED_OPTIONS.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => handleSpeedChange(val)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                speed === val ? "text-white" : "text-foreground-muted"
              }`}
              style={speed === val ? { backgroundColor: accentVar } : undefined}
            >
              {val}x
            </button>
          ))}
        </div>
      </div>

      {/* Context Hint */}
      {slide.contextHintEn && (
        <div className="rounded-2xl border border-border p-3.5 text-sm glass-pill">
          <p className="font-medium text-foreground">{slide.contextHintEn}</p>
          {initialShowMm && slide.contextHintMm && (
            <p className="mt-1 text-xs text-foreground-muted text-mm">
              {slide.contextHintMm}
            </p>
          )}
        </div>
      )}

      {/* Audio Player Console + Play/Pause/Stop + Animated Equalizer */}
      <div
        className="flex flex-col items-center justify-between gap-5 rounded-3xl border p-5 sm:flex-row"
        style={{ backgroundColor: softVar, borderColor: borderVar }}
      >
        <div className="flex items-center gap-3.5">
          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={handleTogglePlayPause}
            aria-label={isPlaying ? "Pause dialogue" : isPaused ? "Resume dialogue" : "Play dialogue"}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg"
            style={{ backgroundColor: accentVar }}
          >
            {isPlaying ? (
              <Pause className="h-6 w-6 fill-current" />
            ) : (
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            )}
          </motion.button>

          {(isPlaying || isPaused) && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileTap={{ scale: 0.94 }}
              onClick={stopAll}
              aria-label="Stop playback"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-white/85 text-foreground shadow-sm transition-colors hover:bg-white dark:bg-[#0f2229]/90 dark:hover:bg-[#0f2229]"
            >
              <Square className="h-4 w-4 fill-current" />
            </motion.button>
          )}

          <div>
            <p className="text-sm font-extrabold text-foreground">
              {isPlaying
                ? "Playing dialogue..."
                : isPaused
                ? "Paused — tap Play to resume"
                : "Tap Play to listen"}
            </p>
            <p className="text-xs text-foreground-muted">
              {uniqueSpeakers.length}{" "}
              {uniqueSpeakers.length === 1 ? "speaker" : "speakers"} ·{" "}
              {slide.transcript.length} lines · {speed}x speed
            </p>
          </div>
        </div>

        {/* Animated Equalizer Visualizer */}
        <div
          aria-hidden="true"
          className="flex h-10 items-end gap-1.5 px-2"
        >
          {BAR_HEIGHTS.map((h, i) => (
            <motion.span
              key={i}
              animate={
                isPlaying
                  ? {
                      height: [8, h, Math.max(8, h * 0.45), h * 0.9, 8],
                    }
                  : { height: 8 }
              }
              transition={
                isPlaying
                  ? {
                      duration: 0.85 + (i % 3) * 0.18,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.05,
                    }
                  : { duration: 0.25 }
              }
              className="w-1.5 rounded-full"
              style={{ backgroundColor: accentVar }}
            />
          ))}
        </div>
      </div>

      {/* Multi-Speaker Cast Pills */}
      {uniqueSpeakers.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-foreground-muted">
            <Users className="h-3.5 w-3.5" />
            Speakers:
          </span>
          {uniqueSpeakers.map((sp) => {
            const isSpeakingNow =
              activeLineIdx >= 0 &&
              slide.transcript[activeLineIdx]?.speaker.trim().toLowerCase() ===
                sp.key;
            return (
              <span
                key={sp.key}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition-all ${
                  sp.theme.badgeClass
                } ${isSpeakingNow ? "scale-105 shadow-sm" : "opacity-85"}`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${sp.theme.dotClass} ${
                    isSpeakingNow && isPlaying ? "animate-ping" : ""
                  }`}
                />
                <span>{sp.name}</span>
              </span>
            );
          })}
        </div>
      )}

      {/* Transcript Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setTranscriptOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold glass-pill text-foreground transition-colors hover:bg-surface-muted"
        >
          {transcriptOpen ? (
            <EyeOff className="h-3.5 w-3.5" />
          ) : (
            <Eye className="h-3.5 w-3.5" />
          )}
          <span>{transcriptOpen ? "Hide Transcript" : "Show Transcript"}</span>
        </button>

        {transcriptOpen && (
          <button
            type="button"
            onClick={() => setShowLineMm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold glass-pill text-foreground-muted hover:text-foreground"
          >
            <Languages className="h-3.5 w-3.5" style={{ color: accentVar }} />
            <span>{showLineMm ? "EN + MM" : "EN Only"}</span>
          </button>
        )}
      </div>

      {/* Synced Multi-Speaker Transcript */}
      <AnimatePresence>
        {transcriptOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2.5 overflow-hidden"
          >
            {slide.transcript.map((line, idx) => {
              const isActive = activeLineIdx === idx;
              const spIdx =
                speakerIndexMap.get((line.speaker || "Speaker").trim().toLowerCase()) ??
                idx;
              const theme = SPEAKER_THEMES[spIdx % SPEAKER_THEMES.length];

              return (
                <motion.button
                  key={idx}
                  ref={(el) => {
                    lineRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => handlePlaySingleLine(idx)}
                  animate={isActive ? { scale: 1.01 } : { scale: 1 }}
                  className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
                    isActive ? "shadow-md" : "glass-pill hover:bg-surface-muted"
                  }`}
                  style={
                    isActive
                      ? {
                          backgroundColor: theme.activeBg,
                          borderColor: theme.activeBorder,
                        }
                      : undefined
                  }
                >
                  <div className="flex items-start gap-3">
                    {/* Distinct colored speaker initial avatar with active pulse */}
                    <div className="relative mt-0.5 shrink-0">
                      {isActive && isPlaying && (
                        <span
                          aria-hidden="true"
                          className={`absolute inset-0 animate-ping rounded-full opacity-35 ${theme.dotClass}`}
                        />
                      )}
                      <div
                        className={`relative flex h-9 w-9 items-center justify-center rounded-full border text-xs font-extrabold shadow-sm ${theme.badgeClass}`}
                      >
                        {getInitials(line.speaker)}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${theme.badgeClass}`}
                        >
                          {line.speaker}
                        </span>
                        {isActive && isPlaying && (
                          <ActiveSpeakerWaveform color={theme.accentHex} />
                        )}
                      </div>
                      <p className="mt-1.5 text-base font-bold text-foreground">
                        {line.en}
                      </p>
                      {showLineMm && (
                        <p className="mt-1 text-sm text-foreground-muted text-mm">
                          {line.mm}
                        </p>
                      )}
                    </div>
                  </div>
                  <Volume2
                    className="mt-1 h-4 w-4 shrink-0"
                    style={{
                      color: isActive
                        ? theme.accentHex
                        : "var(--foreground-muted)",
                    }}
                  />
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
