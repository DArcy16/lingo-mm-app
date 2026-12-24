"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  MessageCircle,
  Mic,
  Play,
  Square,
  Volume2,
} from "lucide-react";
import type { SpeakingRoleplaySlide } from "@/types/lesson";
import { playAudioOrSpeech, stopPlayback } from "@/components/player/AudioUtils";
import { inferSpeakerGender, type VoiceGender } from "@/lib/speech";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function createSpeechRecognition(): BrowserSpeechRecognition | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
    | (new () => BrowserSpeechRecognition)
    | undefined;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  return rec;
}

function SpeakerAvatarBadge({
  name,
  gender,
  active,
}: {
  name: string;
  gender: VoiceGender;
  active?: boolean;
}) {
  const initial = (name.trim()[0] ?? "S").toUpperCase();
  const isFemale = gender === "female";

  return (
    <div
      title={`${name} (${isFemale ? "Female voice" : "Male voice"})`}
      className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold shadow-sm transition-transform ${
        active ? "scale-105 ring-2 ring-offset-2 ring-offset-transparent" : ""
      } ${
        isFemale
          ? "border-rose-400/45 bg-gradient-to-br from-rose-500/20 to-amber-500/20 text-rose-700 ring-rose-400/50 dark:border-rose-400/35 dark:from-rose-500/25 dark:to-amber-500/20 dark:text-rose-200"
          : "border-sky-500/45 bg-gradient-to-br from-[#006D77]/20 to-[#00B4D8]/25 text-[#006D77] ring-[#00B4D8]/50 dark:border-[#00B4D8]/40 dark:from-[#006D77]/35 dark:to-[#00B4D8]/25 dark:text-[#7CE8FF]"
      }`}
    >
      <span>{initial}</span>
      <span
        aria-hidden="true"
        className={`absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white text-[9px] font-bold leading-none shadow-sm dark:border-[#0f2229] ${
          isFemale
            ? "bg-rose-500 text-white"
            : "bg-[#006D77] text-white dark:bg-[#00B4D8] dark:text-[#0b1c22]"
        }`}
      >
        {isFemale ? "♀" : "♂"}
      </span>
    </div>
  );
}

interface SpeakingRoleplaySlideViewProps {
  slide: SpeakingRoleplaySlide;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

export function SpeakingRoleplaySlideView({
  slide,
  showMm,
  accentVar,
  softVar,
  borderVar,
}: SpeakingRoleplaySlideViewProps) {
  const [partnerSpeaking, setPartnerSpeaking] = useState(false);
  const [sampleSpeaking, setSampleSpeaking] = useState(false);
  const [userTurnReady, setUserTurnReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [spokenText, setSpokenText] = useState("");
  const [micNote, setMicNote] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const { partnerGender, userGender } = useMemo(() => {
    const resolvedPartner: VoiceGender =
      slide.partnerGender ?? inferSpeakerGender(slide.partnerName, "female");
    const resolvedUser: VoiceGender =
      slide.userGender ?? (resolvedPartner === "female" ? "male" : "female");
    return { partnerGender: resolvedPartner, userGender: resolvedUser };
  }, [slide.partnerGender, slide.partnerName, slide.userGender]);

  useEffect(() => {
    return () => {
      stopPlayback();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (recorderRef.current && recorderRef.current.state === "recording") {
        recorderRef.current.stop();
      }
      recognitionRef.current?.stop();
    };
  }, [recordedUrl]);

  const handlePlayPartner = () => {
    setSampleSpeaking(false);
    setPartnerSpeaking(true);
    playAudioOrSpeech({
      text: slide.partnerLineEn,
      rate: 0.9,
      gender: partnerGender,
      onEnd: () => {
        setPartnerSpeaking(false);
        setUserTurnReady(true);
      },
    });
  };

  const handlePlaySampleAnswer = () => {
    setPartnerSpeaking(false);
    setSampleSpeaking(true);
    playAudioOrSpeech({
      text: slide.userPromptEn,
      rate: 0.9,
      gender: userGender,
      onEnd: () => {
        setSampleSpeaking(false);
        setUserTurnReady(true);
      },
    });
  };

  const handleToggleMic = async () => {
    if (recording) {
      recorderRef.current?.stop();
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    stopPlayback();
    setPartnerSpeaking(false);
    setSampleSpeaking(false);
    setMicNote(null);
    setSpokenText("");

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setMicNote(
        "Microphone capture isn't available here—practice speaking your reply aloud!"
      );
      setUserTurnReady(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(URL.createObjectURL(blob));
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setUserTurnReady(true);

      const rec = createSpeechRecognition();
      if (rec) {
        rec.onresult = (ev) => {
          const text = ev.results?.[0]?.[0]?.transcript ?? "";
          setSpokenText(text);
        };
        rec.onerror = () => {};
        recognitionRef.current = rec;
        try {
          rec.start();
        } catch {
          // Ignore
        }
      }
    } catch {
      setMicNote("Microphone permission denied. Practice replying aloud!");
      setRecording(false);
    }
  };

  const keywords = slide.expectedKeywords ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
          style={{ backgroundColor: softVar, color: accentVar }}
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Mini Roleplay Dialogue
        </span>
        <span className="text-xs font-medium text-foreground-muted">
          1. Hear {slide.partnerName} → 2. Speak your line
        </span>
      </div>

      {/* Animated Chat Bubble Stack */}
      <div className="space-y-4">
        {/* Person A Bubble (Left) */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          className="mr-auto flex max-w-xl items-start gap-3"
        >
          <SpeakerAvatarBadge
            name={slide.partnerName}
            gender={partnerGender}
            active={partnerSpeaking}
          />
          <div className="flex-1 rounded-3xl rounded-tl-md border border-border p-5 glass-pill">
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: accentVar }}
              >
                {slide.partnerName}
              </span>
              <button
                type="button"
                onClick={handlePlayPartner}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white shadow-sm"
                style={{ backgroundColor: accentVar }}
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>{partnerSpeaking ? "Speaking..." : "Play Line"}</span>
              </button>
            </div>
            <p className="mt-2.5 text-lg font-extrabold text-foreground">
              &ldquo;{slide.partnerLineEn}&rdquo;
            </p>
            {showMm && (
              <p className="mt-1 text-sm text-foreground-muted text-mm">
                {slide.partnerLineMm}
              </p>
            )}
          </div>
        </motion.div>

        {/* User Bubble (Right) */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.12 }}
          className="ml-auto flex max-w-xl items-start gap-3"
        >
          <div
            className="flex-1 rounded-3xl rounded-tr-md border p-5"
            style={{
              backgroundColor: softVar,
              borderColor: userTurnReady || sampleSpeaking ? accentVar : borderVar,
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: accentVar }}
                >
                  Your Turn
                </span>
                {userTurnReady && (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    Mic Ready
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handlePlaySampleAnswer}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/85 px-3 py-1 text-xs font-bold text-foreground shadow-sm transition-colors hover:bg-white dark:bg-[#0f2229]/90 dark:hover:bg-[#0f2229]"
              >
                <Volume2
                  className="h-3.5 w-3.5"
                  style={{ color: accentVar }}
                />
                <span>
                  {sampleSpeaking ? "Playing Sample..." : "Listen to Sample Answer"}
                </span>
              </button>
            </div>

            <p className="mt-2 text-base font-bold text-foreground">
              {slide.userPromptEn}
            </p>
            {showMm && (
              <p className="mt-1 text-sm text-foreground-muted text-mm">
                {slide.userPromptMm}
              </p>
            )}

            {/* Expected Keywords */}
            {keywords.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {keywords.map((kw) => {
                  const hit = spokenText.toLowerCase().includes(kw.toLowerCase());
                  return (
                    <span
                      key={kw}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        hit
                          ? "bg-emerald-500 text-white"
                          : "bg-white/75 text-foreground dark:bg-slate-900/75"
                      }`}
                    >
                      {hit && <Check className="h-3 w-3" />}
                      {kw}
                    </span>
                  );
                })}
              </div>
            )}

            {/* Mic Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <div className="relative">
                {recording && (
                  <motion.span
                    aria-hidden="true"
                    animate={{ scale: [1, 1.35, 1], opacity: [0.65, 0, 0.65] }}
                    transition={{ duration: 1.3, repeat: Infinity }}
                    className="absolute inset-0 rounded-2xl border-2 border-rose-500"
                  />
                )}
                <button
                  type="button"
                  onClick={handleToggleMic}
                  className="relative inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: recording ? "#e11d48" : accentVar }}
                >
                  {recording ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" />
                      <span>Speak Reply</span>
                    </>
                  )}
                </button>
              </div>

              {recordedUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const audio = new Audio(recordedUrl);
                    void audio.play();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-white/85 px-3.5 py-2.5 text-xs font-bold text-foreground shadow-sm dark:bg-slate-900/85"
                >
                  <Play className="h-3.5 w-3.5 fill-current" style={{ color: accentVar }} />
                  <span>Play My Reply</span>
                </button>
              )}
            </div>

            {spokenText && (
              <p className="mt-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                You said: &ldquo;{spokenText}&rdquo;
              </p>
            )}
            {micNote && (
              <p className="mt-2 text-xs text-foreground-muted">{micNote}</p>
            )}
          </div>

          <SpeakerAvatarBadge
            name="You"
            gender={userGender}
            active={sampleSpeaking || recording}
          />
        </motion.div>
      </div>
    </div>
  );
}
