"use client";

import type { CEFRLevel } from "@/types/lesson";
import type {
  ReviewsSummary,
  SubmitReviewPayload,
  UserReview,
} from "@/types/review";
import {
  REVIEW_COOLDOWN_MS,
  REVIEWS_API_URL,
  STARTER_REVIEWS,
} from "@/data/reviewsConfig";

const CACHE_KEY = "lingo-mm-reviews-cache-v1";
const COOLDOWN_KEY = "lingo-mm-review-last-submit-v1";
const VALID_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

function sanitizeReview(raw: unknown, idx: number): UserReview | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  const comment = typeof obj.comment === "string" ? obj.comment.trim() : "";
  if (!name || !comment) return null;

  const rawRating = Number(obj.rating);
  const rating = Number.isFinite(rawRating)
    ? Math.max(1, Math.min(5, Math.round(rawRating)))
    : 5;

  const level = VALID_LEVELS.includes(obj.level as CEFRLevel)
    ? (obj.level as CEFRLevel)
    : "A1";

  const createdAt =
    typeof obj.createdAt === "string" && obj.createdAt.trim()
      ? obj.createdAt
      : new Date().toISOString();

  const id =
    typeof obj.id === "string" && obj.id.trim()
      ? obj.id
      : `rev-${idx}-${createdAt}`;

  return {
    id,
    name: name.slice(0, 40),
    level,
    rating,
    comment: comment.slice(0, 300),
    createdAt,
  };
}

export function computeReviewsSummary(
  reviews: UserReview[],
  source: ReviewsSummary["source"]
): ReviewsSummary {
  const sorted = [...reviews].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const totalCount = sorted.length;
  const averageRating =
    totalCount > 0
      ? Math.round(
          (sorted.reduce((sum, r) => sum + r.rating, 0) / totalCount) * 10
        ) / 10
      : 0;

  return { reviews: sorted, averageRating, totalCount, source };
}

export function getCachedReviews(): UserReview[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item, idx) => sanitizeReview(item, idx))
      .filter((r): r is UserReview => Boolean(r));
  } catch {
    return [];
  }
}

export function saveCachedReviews(reviews: UserReview[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(reviews.slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getReviewCooldownStatus(): {
  onCooldown: boolean;
  remainingHours: number;
} {
  if (typeof window === "undefined") {
    return { onCooldown: false, remainingHours: 0 };
  }
  try {
    const raw = window.localStorage.getItem(COOLDOWN_KEY);
    if (!raw) return { onCooldown: false, remainingHours: 0 };
    const lastMs = Number(raw);
    if (!Number.isFinite(lastMs)) return { onCooldown: false, remainingHours: 0 };
    const elapsed = Date.now() - lastMs;
    if (elapsed < REVIEW_COOLDOWN_MS) {
      const remainingHours = Math.max(
        1,
        Math.ceil((REVIEW_COOLDOWN_MS - elapsed) / (1000 * 60 * 60))
      );
      return { onCooldown: true, remainingHours };
    }
  } catch {
    // Ignore
  }
  return { onCooldown: false, remainingHours: 0 };
}

function recordReviewCooldown(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  } catch {
    // Ignore
  }
}

export async function fetchReviews(): Promise<ReviewsSummary> {
  const cached = getCachedReviews();

  if (REVIEWS_API_URL) {
    try {
      const res = await fetch(REVIEWS_API_URL, {
        method: "GET",
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as unknown;
        const rows = Array.isArray(json)
          ? json
          : json && typeof json === "object" && Array.isArray((json as { reviews?: unknown[] }).reviews)
          ? (json as { reviews: unknown[] }).reviews
          : [];
        const sanitized = rows
          .map((item, idx) => sanitizeReview(item, idx))
          .filter((r): r is UserReview => Boolean(r));

        if (sanitized.length > 0) {
          saveCachedReviews(sanitized);
          return computeReviewsSummary(sanitized, "remote");
        }
      }
    } catch {
      // Fall back to local cache or starter reviews when offline
    }
  }

  if (cached.length > 0) {
    return computeReviewsSummary(cached, "cache");
  }

  return computeReviewsSummary(STARTER_REVIEWS, "starter");
}

export async function submitReview(
  payload: SubmitReviewPayload
): Promise<{ ok: boolean; review?: UserReview; error?: string }> {
  const cooldown = getReviewCooldownStatus();
  if (cooldown.onCooldown) {
    return {
      ok: false,
      error: `You already submitted a review recently. Please wait about ${cooldown.remainingHours}h before posting another.`,
    };
  }

  const name = payload.name.trim().slice(0, 40);
  const comment = payload.comment.trim().slice(0, 300);
  const rating = Math.max(1, Math.min(5, Math.round(payload.rating)));

  if (!name) {
    return { ok: false, error: "Please enter your name." };
  }
  if (comment.length < 10) {
    return { ok: false, error: "Please write at least 10 characters." };
  }

  const newReview: UserReview = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    level: payload.level,
    rating,
    comment,
    createdAt: new Date().toISOString(),
  };

  if (REVIEWS_API_URL) {
    try {
      // text/plain avoids Google Apps Script CORS preflight OPTIONS errors
      const res = await fetch(REVIEWS_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(newReview),
      });
      if (!res.ok) {
        return {
          ok: false,
          error: "Could not reach the reviews server. Please try again later.",
        };
      }
    } catch {
      return {
        ok: false,
        error: "Network error while submitting your review. Please try again.",
      };
    }
  }

  // Persist optimistically in local cache & enforce 24h cooldown
  const existing = getCachedReviews();
  const baseList = existing.length > 0 ? existing : STARTER_REVIEWS;
  saveCachedReviews([newReview, ...baseList]);
  recordReviewCooldown();

  return { ok: true, review: newReview };
}
