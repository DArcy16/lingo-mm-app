"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Send,
  Star,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useUserStore } from "@/store/useUserStore";
import type { CEFRLevel } from "@/types/lesson";
import type { UserReview } from "@/types/review";
import {
  getReviewCooldownStatus,
  submitReview,
} from "@/lib/reviewsApi";

interface SubmitReviewModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: (review: UserReview) => void;
}

const LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const STAR_LABELS: Record<number, { en: string; mm: string }> = {
  1: { en: "Needs improvement", mm: "တိုးတက်ဖို့လိုသေးတယ်" },
  2: { en: "It's okay", mm: "အဆင်ပြေပါတယ်" },
  3: { en: "Good experience", mm: "ကောင်းပါတယ်" },
  4: { en: "Really helpful!", mm: "အရမ်းအသုံးဝင်တယ်" },
  5: { en: "Love it!", mm: "အရမ်းကြိုက်တယ်" },
};

const MIN_COMMENT = 10;
const MAX_COMMENT = 300;

export function SubmitReviewModal({
  open,
  onClose,
  onSubmitted,
}: SubmitReviewModalProps) {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const { nickname, progress } = useUserStore();

  const [name, setName] = useState("");
  const [level, setLevel] = useState<CEFRLevel>("A1");
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedOk, setSubmittedOk] = useState(false);
  const [cooldownHours, setCooldownHours] = useState<number>(0);

  useEffect(() => {
    if (!open) return;
    setName(nickname || "");
    setLevel(progress.currentLevel);
    setRating(5);
    setHoverRating(0);
    setComment("");
    setError(null);
    setSubmittedOk(false);
    const cd = getReviewCooldownStatus();
    setCooldownHours(cd.onCooldown ? cd.remainingHours : 0);
  }, [open, nickname, progress.currentLevel]);

  const activeStar = hoverRating || rating;
  const trimmedComment = comment.trim();
  const canSubmit =
    !submitting &&
    cooldownHours === 0 &&
    name.trim().length > 0 &&
    trimmedComment.length >= MIN_COMMENT &&
    trimmedComment.length <= MAX_COMMENT;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);

    const res = await submitReview({
      name: name.trim(),
      level,
      rating,
      comment: trimmedComment,
    });

    setSubmitting(false);

    if (!res.ok || !res.review) {
      setError(res.error ?? "Could not submit your review.");
      return;
    }

    onSubmitted(res.review);
    setSubmittedOk(true);

    try {
      confetti({
        particleCount: 65,
        spread: 65,
        origin: { y: 0.6 },
        colors: ["#006D77", "#00B4D8", "#00E5A3", "#f59e0b"],
      });
    } catch {
      // Ignore confetti errors
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-review-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl glass-card p-6 sm:p-7 shadow-2xl"
            style={{ borderColor: "rgba(0, 180, 216, 0.35)" }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="submit-review-title"
                  className={`text-xl font-extrabold tracking-tight text-foreground ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {isMyanmar
                    ? "သုံးသပ်ချက်ရေးရန် · Write a Review"
                    : "Write a Review"}
                </h2>
                <p className="mt-1 text-xs text-foreground-muted text-mm">
                  {isMyanmar
                    ? "Lingo MM နှင့်ပတ်သက်ပြီး သင့်အတွေ့အကြုံကို မျှဝေပေးပါ။"
                    : "Share your learning experience with the Lingo MM community."}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close review modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full glass-pill text-foreground-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submittedOk ? (
              <div className="py-8 text-center">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 280, damping: 18 }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-highlight/20 text-brand-primary dark:text-brand-highlight"
                >
                  <CheckCircle2 className="h-9 w-9" />
                </motion.div>
                <h3 className="mt-4 text-xl font-extrabold text-foreground">
                  Thank you for your review!
                </h3>
                <p className="mt-1 text-sm text-foreground-muted text-mm">
                  သုံးသပ်ချက်မျှဝေပေးတဲ့အတွက် ကျေးဇူးအများကြီးတင်ပါတယ်။
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 inline-flex items-center justify-center rounded-2xl px-6 py-3 text-sm font-extrabold text-white brand-gradient-bg shadow-md"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {cooldownHours > 0 && (
                  <div className="flex items-start gap-2 rounded-2xl bg-amber-500/12 p-3.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      You already posted a review recently. You can post another
                      in about {cooldownHours}h.
                    </span>
                  </div>
                )}

                {/* Interactive 1–5 Star Picker */}
                <div className="rounded-2xl border border-border p-4 text-center">
                  <div className="text-xs font-bold uppercase tracking-wider text-foreground-muted">
                    Your Rating
                  </div>
                  <div className="mt-2.5 flex items-center justify-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const lit = star <= activeStar;
                      return (
                        <motion.button
                          key={star}
                          type="button"
                          whileHover={{ scale: 1.18 }}
                          whileTap={{ scale: 0.9 }}
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="p-1 focus:outline-none"
                        >
                          <Star
                            className={`h-8 w-8 transition-colors ${
                              lit
                                ? "fill-amber-400 text-amber-400 drop-shadow-sm"
                                : "text-slate-300 dark:text-slate-700"
                            }`}
                          />
                        </motion.button>
                      );
                    })}
                  </div>
                  <div className="mt-2 text-xs font-bold text-brand-primary dark:text-brand-highlight text-mm">
                    {STAR_LABELS[activeStar].en} / {STAR_LABELS[activeStar].mm}
                  </div>
                </div>

                {/* Name & CEFR Level Row */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="review-name-input"
                      className="block text-xs font-bold text-foreground-muted"
                    >
                      {isMyanmar ? "သင့်အမည်" : "Your Name"}
                    </label>
                    <input
                      id="review-name-input"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value.slice(0, 40))}
                      maxLength={40}
                      placeholder="e.g., Alex or မင်းမင်း"
                      className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7] text-mm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="review-level-select"
                      className="block text-xs font-bold text-foreground-muted"
                    >
                      {isMyanmar ? "CEFR အဆင့်" : "Level"}
                    </label>
                    <select
                      id="review-level-select"
                      value={level}
                      onChange={(e) => setLevel(e.target.value as CEFRLevel)}
                      className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-bold text-[#1A2E35] focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7]"
                    >
                      {LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Comment Textarea */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="review-comment-input"
                      className="text-xs font-bold text-foreground-muted"
                    >
                      {isMyanmar ? "သုံးသပ်ချက်" : "Your Review"}
                    </label>
                    <span
                      className={`text-[11px] font-semibold ${
                        trimmedComment.length < MIN_COMMENT
                          ? "text-foreground-muted"
                          : "text-brand-primary dark:text-brand-highlight"
                      }`}
                    >
                      {comment.length}/{MAX_COMMENT}
                    </span>
                  </div>
                  <textarea
                    id="review-comment-input"
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
                    maxLength={MAX_COMMENT}
                    placeholder="What do you like most about Lingo MM? (Lingo MM မှာ အကြိုက်ဆုံးအချက်ကို ရေးပေးပါ...)"
                    className="mt-1.5 w-full rounded-2xl border border-border bg-white p-3.5 text-sm font-medium leading-relaxed text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7] text-mm"
                  />
                  <p className="mt-1 text-[11px] text-foreground-muted">
                    Minimum {MIN_COMMENT} characters (English or Myanmar Unicode).
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-xl bg-rose-500/12 px-3.5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!canSubmit}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold text-white transition-all ${
                    canSubmit
                      ? "brand-gradient-bg shadow-lg hover:-translate-y-0.5"
                      : "cursor-not-allowed bg-slate-400/40 text-foreground-muted dark:bg-slate-700/60"
                  }`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>
                        {isMyanmar ? "သုံးသပ်ချက် ပေးပို့မည်" : "Submit Review"}
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
