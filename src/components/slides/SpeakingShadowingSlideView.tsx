"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, Mic, Play, Square, Volume2 } from "lucide-react";
import type { SpeakingShadowingSlide } from "@/types/lesson";
import { playAudioOrSpeech } from "@/components/player/AudioUtils";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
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

interface SpeakingShadowingSlideViewProps {
  slide: SpeakingShadowingSlide;
  showMm: boolean;
  accentVar: string;
  softVar: string;
  borderVar: string;
}

export function SpeakingShadowingSlideView({
  slide,
  showMm,
  accentVar,
  softVar,
  borderVar,
}: SpeakingShadowingSlideViewProps) {
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string>("");
  const [micNote, setMicNote] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (recorderRef.current && recorderRef.current.state === "recording") {
        recorderRef.current.stop();
      }
      recognitionRef.current?.stop();
    };
  }, [recordedUrl]);

  const handlePlayNative = () => {
    playAudioOrSpeech({
      audioUrl: slide.audioUrl,
      text: slide.targetText,
      rate: slide.speechRate ?? 0.86,
    });
  };

  const handleToggleRecord = async () => {
    if (recording) {
      recorderRef.current?.stop();
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    setMicNote(null);
    setTranscript("");

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setMicNote(
        "Microphone recording is not supported in this browser. Practice repeating aloud after the native audio!"
      );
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

      // Optional SpeechRecognition word-matching
      const rec = createSpeechRecognition();
      if (rec) {
        rec.onresult = (event) => {
          const spoken = event.results?.[0]?.[0]?.transcript ?? "";
          setTranscript(spoken);
        };
        rec.onerror = () => {
          // Graceful fallback: MediaRecorder playback still works
        };
        recognitionRef.current = rec;
        try {
          rec.start();
        } catch {
          // Ignore SpeechRecognition start failures
        }
      }
    } catch {
      setMicNote(
        "Microphone permission was denied. You can still listen and shadow aloud."
      );
      setRecording(false);
    }
  };

  const handleReplayUser = () => {
    if (!recordedUrl) return;
    const audio = new Audio(recordedUrl);
    void audio.play();
  };

  // Word-level matching highlight if SpeechRecognition returned a transcript
  const targetWords = slide.targetText.split(/\s+/);
  const spokenLower = transcript.toLowerCase();

  return (
    <div className="space-y-5 text-center">
      <div>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
          style={{ backgroundColor: softVar, color: accentVar }}
        >
          <Mic className="h-3.5 w-3.5" />
          Speaking Shadowing
        </span>
        <p className="mt-2.5 text-sm font-medium text-foreground-muted">
          {slide.promptEn}
        </p>
        {showMm && (
          <p className="mt-0.5 text-sm text-foreground-muted text-mm">
            {slide.promptMm}
          </p>
        )}
      </div>

      {/* Target Phrase Card with optional SpeechRecognition word highlights */}
      <div
        className="mx-auto max-w-xl rounded-3xl border p-6 glass-pill"
        style={{ borderColor: borderVar }}
      >
        <div className="flex flex-wrap justify-center gap-x-2 gap-y-1 text-2xl font-extrabold sm:text-3xl">
          {targetWords.map((word, idx) => {
            const clean = word.replace(/[^a-zA-Z']/g, "").toLowerCase();
            const matched = Boolean(transcript && clean && spokenLower.includes(clean));
            return (
              <span
                key={idx}
                className={
                  matched ? "text-emerald-500 transition-colors" : "text-foreground"
                }
              >
                {word}
              </span>
            );
          })}
        </div>

        {showMm && slide.mmPhonetic && (
          <p
            className="mt-2 text-base font-semibold text-mm"
            style={{ color: accentVar }}
          >
            {slide.mmPhonetic}
          </p>
        )}

        {/* Step 1 + Step 2 Action Row */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handlePlayNative}
            className="inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold glass-card text-foreground transition-transform hover:-translate-y-0.5"
          >
            <Volume2 className="h-4 w-4" style={{ color: accentVar }} />
            <span>1. Native Audio</span>
          </button>

          <div className="relative">
            {recording && (
              <motion.span
                aria-hidden="true"
                animate={{ scale: [1, 1.38, 1], opacity: [0.65, 0, 0.65] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-2xl"
                style={{ border: `2px solid ${accentVar}` }}
              />
            )}
            <button
              type="button"
              onClick={handleToggleRecord}
              className="relative inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white shadow-md transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: recording ? "#e11d48" : accentVar,
              }}
            >
              {recording ? (
                <>
                  <Square className="h-4 w-4 fill-current" />
                  <span>Stop Recording</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  <span>2. Record Voice</span>
                </>
              )}
            </button>
          </div>

          {recordedUrl && (
            <button
              type="button"
              onClick={handleReplayUser}
              className="inline-flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-3 text-sm font-bold text-emerald-700 dark:text-emerald-300 transition-transform hover:-translate-y-0.5"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>3. Replay Mine</span>
            </button>
          )}
        </div>

        {transcript && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <Check className="h-3.5 w-3.5" />
            <span>Heard: &ldquo;{transcript}&rdquo;</span>
          </div>
        )}

        {micNote && (
          <p className="mt-4 text-xs text-foreground-muted">{micNote}</p>
        )}
      </div>
    </div>
  );
}
