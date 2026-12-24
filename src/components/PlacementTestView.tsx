"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { assignDialogueGenders, speakText, stopSpeech } from "@/lib/speech";
import { useUserStore } from "@/store/useUserStore";
import type { CEFRLevel } from "@/types/lesson";
import type {
  ListeningPlacementTask,
  PlacementBandId,
  PlacementResult,
  PlacementSkill,
  PlacementTask,
  PlacementTaskOutcome,
  PlacementTestData,
  ReadingPlacementTask,
  SpeakingPlacementTask,
  WritingPlacementTask,
} from "@/types/placement";
import {
  computeBandScore,
  computeFinalPlacementResult,
  evaluateBandTransition,
  scoreListeningTask,
  scoreReadingTask,
  scoreSpeakingTranscript,
  scoreWritingTask,
} from "@/lib/placementScoring";

const SKILL_BADGE: Record<
  PlacementSkill,
  {
    label: string;
    color: string;
    soft: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  listening: {
    label: "Listening",
    color: "var(--skill-listening)",
    soft: "var(--skill-listening-soft)",
    icon: Headphones,
  },
  speaking: {
    label: "Speaking",
    color: "var(--skill-speaking)",
    soft: "var(--skill-speaking-soft)",
    icon: Mic,
  },
  reading: {
    label: "Reading",
    color: "var(--skill-reading)",
    soft: "var(--skill-reading-soft)",
    icon: BookOpen,
  },
  writing: {
    label: "Writing",
    color: "var(--skill-writing)",
    soft: "var(--skill-writing-soft)",
    icon: PenTool,
  },
};

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type Phase = "intro" | "testing" | "checkpoint" | "result";

export function PlacementTestView() {
  const router = useRouter();
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const { savePlacementRecommendation, applyPlacementSkip } = useUserStore();

  const [testData, setTestData] = useState<PlacementTestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>("intro");
  const [currentBand, setCurrentBand] = useState<PlacementBandId>("band1");
  const [taskIndex, setTaskIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<PlacementTaskOutcome[]>([]);
  const [speakingSkippedEver, setSpeakingSkippedEver] = useState(false);
  const [finalResult, setFinalResult] = useState<PlacementResult | null>(null);
  const [skipLessons, setSkipLessons] = useState(true);
  const [skipVocab, setSkipVocab] = useState(true);

  // Per-task answer states
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [fillAnswer, setFillAnswer] = useState<string>("");
  const [placedWords, setPlacedWords] = useState<Array<{ id: string; word: string }>>([]);
  const [textAnswer, setTextAnswer] = useState<string>("");

  // Audio playback state (Listening)
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [playCount, setPlayCount] = useState(0);

  // Speaking task state (SpeechRecognition + MediaRecorder fallback)
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState("");
  const [speakingScore, setSpeakingScore] = useState<number | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  // MediaRecorder fallback
  const [isRecordingFallback, setIsRecordingFallback] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Load static placement-test.json
  useEffect(() => {
    let active = true;
    fetch("/data/placement-test.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<PlacementTestData>;
      })
      .then((json) => {
        if (active) setTestData(json);
      })
      .catch(() => {
        if (active) setLoadError("Could not load the placement test data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Detect SpeechRecognition support on client
  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  const stopAllAudio = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeakingAudio(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListeningMic(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsRecordingFallback(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [stopAllAudio]);

  const resetTaskInputs = useCallback(() => {
    stopAllAudio();
    setSelectedOption("");
    setFillAnswer("");
    setPlacedWords([]);
    setTextAnswer("");
    setPlayCount(0);
    setSpokenTranscript("");
    setSpeakingScore(null);
    setMicError(null);
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }
  }, [stopAllAudio, recordedAudioUrl]);

  const currentBandObj = testData ? testData.bands[currentBand] : null;
  const currentTask: PlacementTask | null =
    currentBandObj && currentBandObj.tasks[taskIndex]
      ? currentBandObj.tasks[taskIndex]
      : null;

  // Play Web Speech API audio for Listening tasks with distinct male/female voices
  const playListeningAudio = (task: ListeningPlacementTask) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (isSpeakingAudio) {
      stopSpeech();
      setIsSpeakingAudio(false);
      return;
    }

    stopSpeech();
    setIsSpeakingAudio(true);
    setPlayCount((c) => c + 1);

    const lines = task.audioLines;
    const genders = assignDialogueGenders(
      lines.map((l) => ({ speaker: l.speaker }))
    );
    let idx = 0;

    const speakNext = () => {
      if (idx >= lines.length) {
        setIsSpeakingAudio(false);
        return;
      }
      const line = lines[idx];
      const gender = genders[idx];
      void speakText(line.text, {
        rate: task.speechRate,
        gender,
        cancelExisting: false,
        onEnd: () => {
          idx += 1;
          speakNext();
        },
        onError: () => {
          setIsSpeakingAudio(false);
        },
      });
    };

    speakNext();
  };

  // Start SpeechRecognition for Speaking task
  const handleStartSpeechRecognition = (task: SpeakingPlacementTask) => {
    setMicError(null);
    if (isListeningMic) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListeningMic(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setMicError("Speech recognition is unavailable in this browser.");
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = "en-US";
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.continuous = false;

      rec.onresult = (event) => {
        let full = "";
        for (let i = 0; i < event.results.length; i++) {
          full += event.results[i][0].transcript + " ";
        }
        const cleaned = full.trim();
        setSpokenTranscript(cleaned);
        setSpeakingScore(scoreSpeakingTranscript(task.targetText, cleaned));
      };

      rec.onerror = () => {
        setMicError(
          "Could not capture microphone audio. You can retry, record manually, or skip speaking."
        );
        setIsListeningMic(false);
      };

      rec.onend = () => {
        setIsListeningMic(false);
      };

      recognitionRef.current = rec;
      setIsListeningMic(true);
      rec.start();
    } catch {
      setMicError("Microphone permission was blocked or unavailable.");
      setIsListeningMic(false);
    }
  };

  // Graceful MediaRecorder fallback for browsers without SpeechRecognition
  const handleToggleFallbackRecorder = async () => {
    setMicError(null);
    if (isRecordingFallback) {
      mediaRecorderRef.current?.stop();
      setIsRecordingFallback(false);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setMicError("Microphone recording is not available on this device.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setRecordedAudioUrl(url);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setIsRecordingFallback(true);
    } catch {
      setMicError("Microphone access denied. You can skip speaking below.");
    }
  };

  const finishTest = useCallback(
    (
      allOutcomes: PlacementTaskOutcome[],
      assignedLevel: CEFRLevel,
      skippedSpeaking: boolean
    ) => {
      const res = computeFinalPlacementResult(
        allOutcomes,
        assignedLevel,
        skippedSpeaking
      );
      setFinalResult(res);
      setSkipLessons(true);
      setSkipVocab(true);
      savePlacementRecommendation(res.level, res);
      setPhase("result");
      try {
        confetti({
          particleCount: 70,
          spread: 68,
          origin: { y: 0.6 },
          colors: ["#006D77", "#00B4D8", "#00E5A3", "#f59e0b"],
        });
      } catch {
        // ignore
      }
    },
    [savePlacementRecommendation]
  );

  const advanceAfterOutcome = (
    outcome: PlacementTaskOutcome,
    skippedSpeakingNow = false
  ) => {
    const nextOutcomes = [...outcomes, outcome];
    const nextSpeakingSkipped = speakingSkippedEver || skippedSpeakingNow;
    setOutcomes(nextOutcomes);
    if (skippedSpeakingNow) setSpeakingSkippedEver(true);
    resetTaskInputs();

    if (!currentBandObj) return;
    if (taskIndex + 1 < currentBandObj.tasks.length) {
      setTaskIndex(taskIndex + 1);
      return;
    }

    // End of current band -> evaluate adaptive transition
    const bandScore = computeBandScore(nextOutcomes, currentBand);
    const decision = evaluateBandTransition(currentBand, bandScore);

    if (decision.action === "finish") {
      finishTest(nextOutcomes, decision.assignedLevel, nextSpeakingSkipped);
    } else if (decision.action === "offer_band2") {
      setPhase("checkpoint");
    } else {
      setCurrentBand(decision.nextBand);
      setTaskIndex(0);
    }
  };

  const canSubmitCurrentTask = (): boolean => {
    if (!currentTask) return false;
    switch (currentTask.skill) {
      case "listening":
        return currentTask.interactionMode === "mcq"
          ? Boolean(selectedOption)
          : fillAnswer.trim().length > 0;
      case "speaking":
        return speakingScore !== null;
      case "reading":
        return Boolean(selectedOption);
      case "writing":
        if (currentTask.mode === "word_order") {
          return placedWords.length === (currentTask.scrambledWords?.length ?? 0);
        }
        return textAnswer.trim().length >= 8;
    }
  };

  const handleSubmitTask = () => {
    if (!currentTask) return;
    let score = 0;

    if (currentTask.skill === "listening") {
      score = scoreListeningTask(
        currentTask,
        currentTask.interactionMode === "mcq" ? selectedOption : fillAnswer
      );
    } else if (currentTask.skill === "speaking") {
      score = speakingScore ?? 0;
    } else if (currentTask.skill === "reading") {
      score = scoreReadingTask(currentTask, selectedOption);
    } else if (currentTask.skill === "writing") {
      score = scoreWritingTask(
        currentTask,
        currentTask.mode === "word_order"
          ? placedWords.map((p) => p.word)
          : textAnswer
      );
    }

    advanceAfterOutcome({
      taskId: currentTask.id,
      band: currentTask.band,
      skill: currentTask.skill,
      score,
    });
  };

  const handleSkipSpeaking = () => {
    if (!currentTask || currentTask.skill !== "speaking") return;
    advanceAfterOutcome(
      {
        taskId: currentTask.id,
        band: currentTask.band,
        skill: "speaking",
        score: 0,
        skipped: true,
      },
      true
    );
  };

  const handleStartRecommended = () => {
    if (!finalResult) return;
    applyPlacementSkip(
      finalResult.level,
      { skipLessons, skipVocab },
      finalResult
    );
    router.push("/dashboard");
  };

  const handleStartFromA1 = () => {
    if (!finalResult) return;
    applyPlacementSkip(
      "A1",
      { skipLessons: true, skipVocab: true },
      finalResult
    );
    router.push("/dashboard");
  };

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-2xl items-center justify-center px-4">
        <div className="flex items-center gap-3 rounded-2xl glass-card px-6 py-4 text-sm font-semibold text-foreground-muted">
          <Loader2 className="h-5 w-5 animate-spin text-brand-accent" />
          <span>Loading 4-Skill Placement Test...</span>
        </div>
      </div>
    );
  }

  if (loadError || !testData) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
        <p className="text-base font-bold text-foreground">
          {loadError ?? "Placement test unavailable."}
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-white brand-gradient-bg"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // ==========================================
  // 1. INTRO SCREEN
  // ==========================================
  if (phase === "intro") {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl glass-card p-6 sm:p-10"
          style={{ borderColor: "rgba(0, 180, 216, 0.3)" }}
        >
          <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold bg-brand-highlight/15 text-brand-primary dark:text-brand-highlight">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Adaptive CEFR A1 – C2 · ~{testData.estimatedMinutes} mins</span>
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {testData.titleEn}
          </h1>
          <p className="mt-1.5 text-base font-semibold text-brand-primary dark:text-brand-accent text-mm">
            {testData.titleMm}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-foreground-muted">
            {testData.subtitleEn}
          </p>
          <p className="mt-1 text-sm text-foreground-muted text-mm">
            {testData.subtitleMm}
          </p>

          {/* 4 Skills Grid */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["listening", "speaking", "reading", "writing"] as PlacementSkill[]).map(
              (sk) => {
                const meta = SKILL_BADGE[sk];
                const Icon = meta.icon;
                return (
                  <div
                    key={sk}
                    className="flex flex-col items-center rounded-2xl p-3.5 text-center glass-pill"
                  >
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl"
                      style={{ backgroundColor: meta.soft, color: meta.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="mt-2 text-xs font-extrabold text-foreground">
                      {meta.label}
                    </span>
                  </div>
                );
              }
            )}
          </div>

          <div className="mt-6 rounded-2xl bg-brand-primary/8 px-4 py-3 text-xs text-foreground-muted dark:bg-brand-accent/10">
            <strong className="text-foreground">How it works:</strong> You start in Stage 1
            (A1–A2). Score strongly and the test automatically adapts up to B1–B2 and C1–C2.
            No translations or hints are shown during tasks for an authentic CEFR result.
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setOutcomes([]);
                setCurrentBand("band1");
                setTaskIndex(0);
                setSpeakingSkippedEver(false);
                setPhase("testing");
              }}
              className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white brand-gradient-bg shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <span>Start Level Test</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold glass-pill text-foreground-muted hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{isMyanmar ? "နောက်သို့" : "Back"}</span>
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  // ==========================================
  // 2. ADAPTIVE CHECKPOINT (Band 1 50%–75%)
  // ==========================================
  if (phase === "checkpoint") {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="rounded-3xl glass-card p-7 text-center sm:p-10"
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl brand-gradient-bg text-white shadow-lg">
            <Award className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-2xl font-extrabold text-foreground">
            Solid Foundations! You&apos;ve reached A2
          </h2>
          <p className="mt-2 text-sm text-foreground-muted">
            You handled everyday A1–A2 tasks well. You can finish now with{" "}
            <strong className="text-foreground">A2 Elementary</strong>, or try Stage 2
            (B1–B2) to see if you place even higher.
          </p>
          <p className="mt-1 text-xs text-foreground-muted text-mm">
            A2 အဆင့်ရရှိထားပါပြီ။ ယခုပဲ A2 ဖြင့် အဆုံးသတ်နိုင်သလို B1–B2 အဆင့်ကို ဆက်လက်စမ်းသပ်ကြည့်နိုင်ပါသည်။
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setCurrentBand("band2");
                setTaskIndex(0);
                setPhase("testing");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white brand-gradient-bg shadow-lg"
            >
              <span>Try Stage 2 (B1–B2)</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => finishTest(outcomes, "A2", speakingSkippedEver)}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold glass-pill text-foreground"
            >
              <span>Finish with A2</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ==========================================
  // 3. RESULT SCREEN
  // ==========================================
  if (phase === "result" && finalResult) {
    const levelInfo = testData.levelDescriptions[finalResult.level];
    const skillsList: PlacementSkill[] = [
      "listening",
      "speaking",
      "reading",
      "writing",
    ];

    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl glass-card p-6 sm:p-10"
          style={{ borderColor: "rgba(0, 229, 163, 0.38)" }}
        >
          {/* Animated CEFR Level Badge */}
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0.6, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="flex h-24 w-24 items-center justify-center rounded-3xl brand-gradient-bg text-4xl font-extrabold text-white shadow-xl"
            >
              {finalResult.level}
            </motion.div>

            <span className="mt-4 rounded-full bg-brand-highlight/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-brand-primary dark:text-brand-highlight">
              Assigned CEFR Level
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-foreground sm:text-3xl">
              {levelInfo.titleEn}
            </h1>
            <p className="mt-1 text-base font-bold text-brand-primary dark:text-brand-accent text-mm">
              {levelInfo.titleMm}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-foreground-muted">
              {levelInfo.summaryEn}
            </p>
            <p className="mt-1 max-w-xl text-sm text-foreground-muted text-mm">
              {levelInfo.summaryMm}
            </p>
          </div>

          {/* 4-Skill Breakdown Bar Chart */}
          <div className="mt-8 rounded-2xl border border-border p-5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-foreground-muted">
              4-Skill Breakdown
            </h2>
            <div className="mt-4 space-y-3.5">
              {skillsList.map((skill, idx) => {
                const meta = SKILL_BADGE[skill];
                const Icon = meta.icon;
                const isSkipped =
                  skill === "speaking" &&
                  Boolean(finalResult.speakingSkipped) &&
                  finalResult.skillScores[skill] === 0;
                const pct = finalResult.skillScores[skill] ?? 0;

                return (
                  <div key={skill} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="inline-flex items-center gap-2 text-foreground">
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-lg"
                          style={{ backgroundColor: meta.soft, color: meta.color }}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        {meta.label}
                      </span>
                      <span className="text-foreground-muted">
                        {isSkipped ? "Skipped (re-weighted)" : `${pct}%`}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: isSkipped ? "0%" : `${pct}%` }}
                        transition={{ duration: 0.7, delay: idx * 0.1, ease: "easeOut" }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bilingual Recommendation Card & Skip Toggles */}
          <div
            className="mt-6 rounded-2xl border p-5"
            style={{
              borderColor: "rgba(0, 180, 216, 0.35)",
              background: "rgba(0, 109, 119, 0.06)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-foreground">
                  Recommended Level: {finalResult.level}
                </h2>
                <p className="text-sm font-bold text-brand-primary dark:text-brand-accent text-mm">
                  သင့်အတွက် အကြံပြုအဆင့် — {finalResult.level}
                </p>
              </div>
              <span className="rounded-full bg-brand-highlight/20 px-3 py-1 text-xs font-extrabold text-brand-primary dark:text-brand-highlight">
                Personalized Path
              </span>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-foreground-muted">
              Based on your 4-skill scores, starting both your Lessons and Daily Vocab at{" "}
              <strong className="text-foreground">{finalResult.level}</strong> keeps your study
              challenging without repeating basics you already know. Your Daily Vocab still starts
              fresh at <strong className="text-foreground">Day 1</strong>, and earlier levels remain
              open anytime.
            </p>
            <p className="mt-1 text-xs text-foreground-muted text-mm">
              သင်၏ စွမ်းရည် ၄ မျိုးရမှတ်အရ သင်ခန်းစာနှင့် နေ့စဉ်ဝေါဟာရ နှစ်မျိုးလုံးကို{" "}
              <strong className="text-foreground">{finalResult.level}</strong> မှ စတင်ရန် အကြံပြုပါသည်။
              နေ့စဉ်ဝေါဟာရသည် Day 1 မှပင် စတင်မည်ဖြစ်ပြီး ယခင်အဆင့်များကိုလည်း အချိန်မရွေး ပြန်လည်လေ့လာနိုင်ပါသည်။
            </p>

            {/* Two Toggle Switches (ON by default) */}
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                role="switch"
                aria-checked={skipLessons}
                onClick={() => setSkipLessons((v) => !v)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3 text-left glass-pill transition-colors hover:bg-surface-elevated"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      skipLessons
                        ? "border-brand-primary bg-brand-primary text-white"
                        : "border-border bg-transparent text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-foreground sm:text-sm">
                      Skip Lessons to {finalResult.level} Unit 1
                    </div>
                    <div className="text-[11px] text-foreground-muted text-mm">
                      သင်ခန်းစာများကို {finalResult.level} Unit 1 မှ တိုက်ရိုက်စတင်မည်
                    </div>
                  </div>
                </div>
                <span
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    skipLessons ? "bg-brand-primary" : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      skipLessons ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={skipVocab}
                onClick={() => setSkipVocab((v) => !v)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3 text-left glass-pill transition-colors hover:bg-surface-elevated"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      skipVocab
                        ? "border-brand-primary bg-brand-primary text-white"
                        : "border-border bg-transparent text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-foreground sm:text-sm">
                      Skip Daily Vocab to {finalResult.level} (starts at Day 1)
                    </div>
                    <div className="text-[11px] text-foreground-muted text-mm">
                      နေ့စဉ်ဝေါဟာရကို {finalResult.level} အဆင့် (Day 1) မှ စတင်မည်
                    </div>
                  </div>
                </div>
                <span
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    skipVocab ? "bg-brand-primary" : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      skipVocab ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleStartRecommended}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white brand-gradient-bg shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <span>Start at {finalResult.level}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            {finalResult.level !== "A1" && (
              <button
                type="button"
                onClick={handleStartFromA1}
                className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold glass-pill text-foreground"
              >
                <span>Start from A1 instead</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  // ==========================================
  // 4. ACTIVE DISTRACTION-FREE TEST PLAYER
  // ==========================================
  if (!currentTask || !currentBandObj) return null;

  const skillMeta = SKILL_BADGE[currentTask.skill];
  const SkillIcon = skillMeta.icon;
  const bandProgressPct = Math.round(
    ((taskIndex + 1) / currentBandObj.tasks.length) * 100
  );

  // Word bank helpers for Band 1 Writing (word_order)
  const wordBankItems =
    currentTask.skill === "writing" && currentTask.mode === "word_order"
      ? (currentTask.scrambledWords ?? []).map((w, i) => ({
          id: `${currentTask.id}-w-${i}`,
          word: w,
        }))
      : [];
  const placedIds = new Set(placedWords.map((p) => p.id));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Top Progress & Skill Bar */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard"
          onClick={stopAllAudio}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold glass-pill text-foreground-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Exit</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="rounded-full px-3 py-1 text-xs font-extrabold glass-pill text-foreground">
            {currentBandObj.cefrRange} · {taskIndex + 1}/{currentBandObj.tasks.length}
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold"
            style={{ backgroundColor: skillMeta.soft, color: skillMeta.color }}
          >
            <SkillIcon className="h-3.5 w-3.5" />
            {skillMeta.label}
          </span>
        </div>
      </div>

      {/* Smooth Progress Bar */}
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
        <motion.div
          animate={{ width: `${bandProgressPct}%` }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="h-full rounded-full brand-gradient-bg"
        />
      </div>

      {/* Animated Task Card */}
      <div className="mt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTask.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="rounded-3xl glass-card p-6 sm:p-8"
          >
            <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
              {currentTask.titleEn}
            </h2>
            <p className="mt-1.5 text-sm text-foreground-muted">
              {currentTask.instructionEn}
            </p>

            {/* ---------- LISTENING TASK ---------- */}
            {currentTask.skill === "listening" && (
              <div className="mt-6 space-y-5">
                <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-border bg-brand-primary/5 p-5 sm:flex-row dark:bg-brand-accent/10">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-primary dark:text-brand-highlight">
                      Audio Clip · {currentTask.speechRate}x Speed
                    </div>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {currentTask.contextEn}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => playListeningAudio(currentTask)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold text-white brand-gradient-bg shadow-md"
                  >
                    {isSpeakingAudio ? (
                      <>
                        <Square className="h-4 w-4 fill-current" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        <span>{playCount > 0 ? "Replay Audio" : "Play Audio"}</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <p className="text-sm font-bold text-foreground">
                    {currentTask.promptEn}
                  </p>

                  {currentTask.interactionMode === "mcq" && currentTask.options && (
                    <div className="mt-3 grid grid-cols-1 gap-2.5">
                      {currentTask.options.map((opt) => {
                        const active = selectedOption === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedOption(opt.id)}
                            className={`flex items-center gap-3 rounded-2xl border p-4 text-left text-sm font-semibold transition-all ${
                              active
                                ? "border-brand-accent bg-brand-accent/12 text-foreground ring-2 ring-brand-accent/30"
                                : "border-border glass-pill text-foreground hover:border-brand-accent/40"
                            }`}
                          >
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold uppercase ${
                                active
                                  ? "brand-gradient-bg text-white"
                                  : "bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {opt.id}
                            </span>
                            <span>{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentTask.interactionMode === "fill" && (
                    <div className="mt-4 rounded-2xl border border-border p-4 text-base font-semibold leading-relaxed text-foreground">
                      <span>{currentTask.sentenceBefore} </span>
                      <input
                        type="text"
                        value={fillAnswer}
                        onChange={(e) => setFillAnswer(e.target.value)}
                        placeholder="Type gate..."
                        className="mx-1 inline-block w-28 rounded-xl border border-brand-accent/50 bg-white px-3 py-1.5 text-center font-mono text-sm font-extrabold text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7]"
                      />
                      <span> {currentTask.sentenceAfter}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ---------- SPEAKING TASK ---------- */}
            {currentTask.skill === "speaking" && (
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl border border-border bg-brand-primary/5 p-5 dark:bg-brand-accent/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
                    {currentTask.contextEn}
                  </div>
                  <p className="mt-2.5 text-lg font-extrabold leading-relaxed text-foreground sm:text-xl">
                    &ldquo;{currentTask.targetText}&rdquo;
                  </p>
                </div>

                {speechSupported ? (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-border p-5 text-center">
                    <button
                      type="button"
                      onClick={() => handleStartSpeechRecognition(currentTask)}
                      className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-[1.02] ${
                        isListeningMic
                          ? "bg-rose-500 animate-pulse"
                          : "brand-gradient-bg"
                      }`}
                    >
                      {isListeningMic ? (
                        <>
                          <Square className="h-4 w-4 fill-current" />
                          <span>Listening... Tap to Stop</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-4.5 w-4.5" />
                          <span>
                            {spokenTranscript ? "Record Again" : "Tap to Speak"}
                          </span>
                        </>
                      )}
                    </button>

                    {spokenTranscript && (
                      <div className="mt-2 w-full rounded-xl glass-pill p-3.5 text-left text-xs">
                        <div className="flex items-center justify-between font-bold text-foreground-muted">
                          <span>Captured Speech</span>
                          <span className="text-brand-primary dark:text-brand-highlight">
                            Match Accuracy: {speakingScore ?? 0}%
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-foreground">
                          {spokenTranscript}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 rounded-2xl border border-border p-5 text-center">
                    <p className="text-xs text-foreground-muted">
                      Live speech recognition isn&apos;t supported in this browser. Record
                      yourself, listen back, and rate your delivery:
                    </p>
                    <button
                      type="button"
                      onClick={handleToggleFallbackRecorder}
                      className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold text-white ${
                        isRecordingFallback ? "bg-rose-500" : "brand-gradient-bg"
                      }`}
                    >
                      <Mic className="h-4 w-4" />
                      <span>
                        {isRecordingFallback ? "Stop Recording" : "Record Voice"}
                      </span>
                    </button>

                    {recordedAudioUrl && (
                      <div className="mt-3 flex flex-col items-center gap-3">
                        <audio controls src={recordedAudioUrl} className="w-full max-w-sm" />
                        <div className="flex flex-wrap justify-center gap-2">
                          {[
                            { label: "Hesitant (45%)", val: 45 },
                            { label: "Clear (80%)", val: 80 },
                            { label: "Natural & Fluent (100%)", val: 100 },
                          ].map((opt) => (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => setSpeakingScore(opt.val)}
                              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                                speakingScore === opt.val
                                  ? "brand-gradient-bg text-white"
                                  : "glass-pill text-foreground"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {micError && (
                  <p className="text-center text-xs font-semibold text-rose-500">
                    {micError}
                  </p>
                )}

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleSkipSpeaking}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-foreground-muted hover:bg-surface-muted hover:text-foreground"
                  >
                    <MicOff className="h-3.5 w-3.5" />
                    <span>Can&apos;t speak right now (weight other 3 skills)</span>
                  </button>
                </div>
              </div>
            )}

            {/* ---------- READING TASK ---------- */}
            {currentTask.skill === "reading" && (
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl border border-border bg-white/85 p-5 dark:bg-[#0f2229]/90">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-brand-primary dark:text-brand-highlight">
                      {currentTask.headerEn}
                    </span>
                    {currentTask.senderOrSource && (
                      <span className="text-[11px] font-medium text-foreground-muted">
                        {currentTask.senderOrSource}
                      </span>
                    )}
                  </div>
                  <div className="mt-3.5 space-y-3 text-sm leading-relaxed text-foreground">
                    {currentTask.passage.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-bold text-foreground">
                    {currentTask.promptEn}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2.5">
                    {currentTask.options.map((opt) => {
                      const active = selectedOption === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedOption(opt.id)}
                          className={`flex items-center gap-3 rounded-2xl border p-4 text-left text-sm font-semibold transition-all ${
                            active
                              ? "border-brand-accent bg-brand-accent/12 text-foreground ring-2 ring-brand-accent/30"
                              : "border-border glass-pill text-foreground hover:border-brand-accent/40"
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold uppercase ${
                              active
                                ? "brand-gradient-bg text-white"
                                : "bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                            }`}
                          >
                            {opt.id}
                          </span>
                          <span>{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ---------- WRITING TASK ---------- */}
            {currentTask.skill === "writing" && (
              <div className="mt-6 space-y-5">
                <p className="text-sm font-bold text-foreground">
                  {currentTask.promptEn}
                </p>

                {currentTask.mode === "word_order" && (
                  <div className="space-y-4">
                    {/* Answer bar */}
                    <div className="min-h-[64px] rounded-2xl border-2 border-dashed border-brand-accent/40 bg-white/70 p-3.5 flex flex-wrap gap-2 items-center dark:bg-[#0f2229]/80">
                      {placedWords.length === 0 && (
                        <span className="text-xs font-medium text-foreground-muted">
                          Tap words below in order...
                        </span>
                      )}
                      {placedWords.map((item) => (
                        <motion.button
                          key={item.id}
                          layoutId={item.id}
                          type="button"
                          onClick={() =>
                            setPlacedWords((prev) =>
                              prev.filter((p) => p.id !== item.id)
                            )
                          }
                          className="rounded-xl px-3.5 py-2 text-sm font-bold text-white brand-gradient-bg shadow-sm"
                        >
                          {item.word}
                        </motion.button>
                      ))}
                    </div>

                    {/* Scrambled bank */}
                    <div className="flex flex-wrap gap-2">
                      {wordBankItems
                        .filter((item) => !placedIds.has(item.id))
                        .map((item) => (
                          <motion.button
                            key={item.id}
                            layoutId={item.id}
                            type="button"
                            onClick={() =>
                              setPlacedWords((prev) => [...prev, item])
                            }
                            className="rounded-xl border border-border glass-pill px-3.5 py-2 text-sm font-bold text-foreground hover:border-brand-accent"
                          >
                            {item.word}
                          </motion.button>
                        ))}
                    </div>

                    {placedWords.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setPlacedWords([])}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted hover:text-foreground"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset order
                      </button>
                    )}
                  </div>
                )}

                {currentTask.mode === "rewrite" && (
                  <div className="space-y-3">
                    {currentTask.sourceSentence && (
                      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm font-semibold text-foreground">
                        &ldquo;{currentTask.sourceSentence}&rdquo;
                      </div>
                    )}
                    <textarea
                      rows={3}
                      value={textAnswer}
                      onChange={(e) => setTextAnswer(e.target.value)}
                      placeholder="Write the corrected sentence here..."
                      className="w-full rounded-2xl border border-border bg-white p-4 text-sm font-semibold text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7]"
                    />
                  </div>
                )}

                {currentTask.mode === "short_answer" && (
                  <div className="space-y-2.5">
                    <textarea
                      rows={4}
                      value={textAnswer}
                      onChange={(e) => setTextAnswer(e.target.value)}
                      placeholder="Write your concise, formal executive rewrite here..."
                      className="w-full rounded-2xl border border-border bg-white p-4 text-sm font-semibold text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7]"
                    />
                    <div className="flex items-center justify-between text-xs font-semibold text-foreground-muted">
                      <span>
                        Word count:{" "}
                        <strong className="text-foreground">
                          {textAnswer.trim()
                            ? textAnswer.trim().split(/\s+/).length
                            : 0}
                        </strong>
                      </span>
                      <span>
                        Target: {currentTask.minWords ?? 15}–
                        {currentTask.maxWords ?? 50} words
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Submit / Continue CTA */}
            <div className="mt-7 flex items-center justify-end border-t border-border pt-5">
              <button
                type="button"
                disabled={!canSubmitCurrentTask()}
                onClick={handleSubmitTask}
                className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold text-white transition-all ${
                  canSubmitCurrentTask()
                    ? "brand-gradient-bg shadow-lg hover:-translate-y-0.5"
                    : "cursor-not-allowed bg-slate-400/40 text-foreground-muted dark:bg-slate-700/60"
                }`}
              >
                <span>
                  {taskIndex + 1 === currentBandObj.tasks.length
                    ? "Submit Stage"
                    : "Next Task"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
