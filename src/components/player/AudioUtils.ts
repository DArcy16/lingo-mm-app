"use client";

import { speakText, stopSpeech, type VoiceGender } from "@/lib/speech";

let activeAudio: HTMLAudioElement | null = null;

export function stopPlayback(): void {
  if (typeof window === "undefined") return;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  stopSpeech();
}

export function playAudioOrSpeech(options: {
  audioUrl?: string;
  text?: string;
  rate?: number;
  gender?: VoiceGender;
  onEnd?: () => void;
}): void {
  if (typeof window === "undefined") return;
  stopPlayback();

  const { audioUrl, text, rate = 0.92, gender, onEnd } = options;

  if (audioUrl) {
    try {
      const audio = new Audio(audioUrl);
      audio.playbackRate = rate;
      audio.onended = () => onEnd?.();
      audio.onerror = () => {
        if (text) {
          void speakText(text, { rate, gender, onEnd, cancelExisting: false });
        } else {
          onEnd?.();
        }
      };
      activeAudio = audio;
      void audio.play().catch(() => {
        if (text) {
          void speakText(text, { rate, gender, onEnd, cancelExisting: false });
        } else {
          onEnd?.();
        }
      });
      return;
    } catch {
      // Fallback to Web Speech API
    }
  }

  if (text) {
    void speakText(text, { rate, gender, onEnd, cancelExisting: false });
  } else {
    onEnd?.();
  }
}
