"use client";

import React from "react";
import { motion } from "motion/react";
import { Star } from "lucide-react";
import type { UserReview } from "@/types/review";

interface ReviewCardProps {
  review: UserReview;
  index?: number;
}

function formatReviewDate(iso: string): string {
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "L";
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function ReviewCard({ review, index = 0 }: ReviewCardProps) {
  const dateStr = formatReviewDate(review.createdAt);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.05, 0.25) }}
      className="flex h-full flex-col justify-between rounded-3xl glass-card p-5 transition-all hover:-translate-y-0.5 hover:border-brand-accent/45"
    >
      <div>
        {/* Top Row: Stars + CEFR Level Pill */}
        <div className="flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-0.5"
            aria-label={`${review.rating} out of 5 stars`}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-4 w-4 ${
                  n <= review.rating
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-300 dark:text-slate-700"
                }`}
              />
            ))}
          </div>
          <span className="rounded-full bg-brand-highlight/15 px-2.5 py-0.5 text-[11px] font-extrabold text-brand-primary dark:text-brand-highlight">
            {review.level}
          </span>
        </div>

        {/* Review Comment */}
        <p className="mt-3.5 text-sm leading-relaxed text-foreground text-mm">
          &ldquo;{review.comment}&rdquo;
        </p>
      </div>

      {/* Footer: Learner Avatar, Name & Date */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full brand-gradient-bg text-xs font-extrabold text-white shadow-sm">
            {getInitials(review.name)}
          </span>
          <span className="truncate text-xs font-bold text-foreground text-mm">
            {review.name}
          </span>
        </div>
        {dateStr && (
          <time
            dateTime={review.createdAt}
            className="shrink-0 text-[11px] font-medium text-foreground-muted"
          >
            {dateStr}
          </time>
        )}
      </div>
    </motion.article>
  );
}
