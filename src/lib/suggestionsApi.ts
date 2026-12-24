"use client";

import type { SuggestionPayload } from "@/types/suggestion";
import { REVIEWS_API_URL } from "@/data/reviewsConfig";

const COOLDOWN_KEY = "lingo-mm-suggestion-last-submit-v1";
const LOCAL_LOG_KEY = "lingo-mm-suggestions-local-v1";
export const SUGGESTION_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

export function getSuggestionCooldownStatus(): {
  onCooldown: boolean;
  remainingMinutes: number;
} {
  if (typeof window === "undefined") {
    return { onCooldown: false, remainingMinutes: 0 };
  }
  try {
    const raw = window.localStorage.getItem(COOLDOWN_KEY);
    if (!raw) return { onCooldown: false, remainingMinutes: 0 };
    const lastMs = Number(raw);
    if (!Number.isFinite(lastMs)) {
      return { onCooldown: false, remainingMinutes: 0 };
    }
    const elapsed = Date.now() - lastMs;
    if (elapsed < SUGGESTION_COOLDOWN_MS) {
      const remainingMinutes = Math.max(
        1,
        Math.ceil((SUGGESTION_COOLDOWN_MS - elapsed) / (1000 * 60))
      );
      return { onCooldown: true, remainingMinutes };
    }
  } catch {
    // Ignore storage errors
  }
  return { onCooldown: false, remainingMinutes: 0 };
}

function recordSuggestionCooldown(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  } catch {
    // Ignore
  }
}

export async function submitSuggestion(
  payload: SuggestionPayload
): Promise<{ ok: boolean; error?: string }> {
  const cooldown = getSuggestionCooldownStatus();
  if (cooldown.onCooldown) {
    return {
      ok: false,
      error: `Please wait about ${cooldown.remainingMinutes} min before sending another suggestion.`,
    };
  }

  const name = payload.name.trim().slice(0, 40);
  const message = payload.message.trim().slice(0, 500);
  const contact = payload.contact?.trim().slice(0, 80) || undefined;

  if (!name) {
    return { ok: false, error: "Please enter your name." };
  }
  if (message.length < 10) {
    return {
      ok: false,
      error: "Please write at least 10 characters so we can understand your suggestion.",
    };
  }

  const bodyPayload: SuggestionPayload & { createdAt: string } = {
    type: "suggestion",
    name,
    level: payload.level,
    category: payload.category,
    message,
    contact,
    pageUrl:
      payload.pageUrl ||
      (typeof window !== "undefined" ? window.location.href : undefined),
    createdAt: new Date().toISOString(),
  };

  if (REVIEWS_API_URL) {
    try {
      // text/plain avoids Google Apps Script CORS preflight OPTIONS errors
      const res = await fetch(REVIEWS_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(bodyPayload),
      });
      if (!res.ok) {
        return {
          ok: false,
          error: "Could not send your suggestion right now. Please try again later.",
        };
      }
    } catch {
      return {
        ok: false,
        error: "Network error while sending your suggestion. Please try again.",
      };
    }
  }

  // Record locally for offline resilience and enforce 5-minute cooldown
  try {
    if (typeof window !== "undefined") {
      const prevRaw = window.localStorage.getItem(LOCAL_LOG_KEY);
      const prev = prevRaw ? (JSON.parse(prevRaw) as unknown[]) : [];
      const next = [bodyPayload, ...(Array.isArray(prev) ? prev : [])].slice(0, 25);
      window.localStorage.setItem(LOCAL_LOG_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  recordSuggestionCooldown();

  return { ok: true };
}
