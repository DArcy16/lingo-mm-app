"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowDownWideNarrow,
  Filter,
  Lightbulb,
  MessageSquarePlus,
  Star,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { CEFRLevel } from "@/types/lesson";
import type { ReviewsSummary, UserReview } from "@/types/review";
import { computeReviewsSummary, fetchReviews } from "@/lib/reviewsApi";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import { SubmitReviewModal } from "@/components/reviews/SubmitReviewModal";
import { openSuggestionModal } from "@/components/SuggestionModal";

const CEFR_LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

export function ReviewsPageView() {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";

  const [summary, setSummary] = useState<ReviewsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [starFilter, setStarFilter] = useState<number | "all">("all");
  const [levelFilter, setLevelFilter] = useState<CEFRLevel | "all">("all");
  const [sortBy, setSortBy] = useState<"newest" | "highest">("newest");

  useEffect(() => {
    let active = true;
    fetchReviews()
      .then((data) => {
        if (active) setSummary(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOptimisticAdd = (newReview: UserReview) => {
    setSummary((prev) => {
      const existing = prev?.reviews ?? [];
      return computeReviewsSummary(
        [newReview, ...existing],
        prev?.source ?? "cache"
      );
    });
  };

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of summary?.reviews ?? []) {
      const k = Math.max(1, Math.min(5, Math.round(r.rating)));
      counts[k] = (counts[k] ?? 0) + 1;
    }
    return counts;
  }, [summary]);

  const filteredReviews = useMemo(() => {
    const list = (summary?.reviews ?? []).filter((r) => {
      if (starFilter !== "all" && r.rating !== starFilter) return false;
      if (levelFilter !== "all" && r.level !== levelFilter) return false;
      return true;
    });

    if (sortBy === "highest") {
      return [...list].sort(
        (a, b) =>
          b.rating - a.rating ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return [...list].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [summary, starFilter, levelFilter, sortBy]);

  const totalCount = summary?.totalCount ?? 0;
  const averageRating = summary?.averageRating ?? 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      {/* Summary Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl glass-card p-6 sm:p-8"
        style={{ borderColor: "rgba(0, 180, 216, 0.3)" }}
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left: Score & CTA */}
          <div className="lg:col-span-5">
            <span className="text-xs font-extrabold uppercase tracking-widest text-brand-primary dark:text-brand-highlight">
              {isMyanmar ? "လေ့လာသူများ၏ အသံ" : "Community Reviews"}
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {isMyanmar ? "သုံးသပ်ချက်များ" : "Learner Reviews"}
            </h1>

            <div className="mt-5 flex items-center gap-4">
              <div className="text-5xl font-extrabold tracking-tight text-foreground">
                {loading ? "—" : averageRating.toFixed(1)}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-5 w-5 ${
                        n <= Math.round(averageRating)
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300 dark:text-slate-700"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs font-semibold text-foreground-muted">
                  Based on {totalCount} {totalCount === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setModalOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-white brand-gradient-bg shadow-lg"
            >
              <MessageSquarePlus className="h-4.5 w-4.5" />
              <span className={isMyanmar ? "text-mm !leading-none" : ""}>
                {isMyanmar
                  ? "သုံးသပ်ချက်ရေးရန် · Write a Review"
                  : "Write a Review / သုံးသပ်ချက်ရေးရန်"}
              </span>
            </motion.button>
          </div>

          {/* Right: 5-Star Breakdown Bar Chart */}
          <div className="space-y-2.5 lg:col-span-7">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = starCounts[star] ?? 0;
              const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
              const active = starFilter === star;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setStarFilter(active ? "all" : star)}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-xs transition-colors ${
                    active ? "bg-brand-accent/15" : "hover:bg-surface-muted"
                  }`}
                >
                  <span className="flex w-10 shrink-0 items-center gap-1 font-bold text-foreground">
                    {star}
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.55, ease: "easeOut" }}
                      className="h-full rounded-full brand-gradient-bg"
                    />
                  </div>
                  <span className="w-10 shrink-0 text-right font-bold text-foreground-muted">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* Private Suggestion / Feedback Secondary Card */}
      <section
        className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:px-6"
        style={{
          borderColor: "rgba(0, 180, 216, 0.28)",
          background:
            "linear-gradient(135deg, rgba(0, 109, 119, 0.08), rgba(0, 229, 163, 0.06))",
        }}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00B4D8]/15 text-[#006D77] dark:text-[#00E5A3]">
            <Lightbulb className="h-5 w-5" />
          </span>
          <div>
            <h2
              className={`text-sm font-extrabold text-foreground ${
                isMyanmar ? "text-mm" : ""
              }`}
            >
              {isMyanmar
                ? "အင်္ဂါရပ်အသစ် သို့မဟုတ် သင်ခန်းစာ တောင်းဆိုလိုပါသလား?"
                : "Have a feature idea, lesson request, or bug report?"}
            </h2>
            <p
              className={`mt-0.5 text-xs text-foreground-muted ${
                isMyanmar ? "text-mm" : ""
              }`}
            >
              {isMyanmar
                ? "သုံးသပ်ချက်များအပြင် Lingo MM အဖွဲ့ထံ သီးသန့်အကြံပြုချက်များ တိုက်ရိုက်ပေးပို့နိုင်ပါသည်။"
                : "Send private suggestions or bug reports directly to the Lingo MM team alongside public reviews."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openSuggestionModal}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#00B4D8]/40 bg-white px-4 py-2.5 text-xs font-extrabold text-[#006D77] shadow-sm transition-transform hover:-translate-y-0.5 dark:border-[#00E5A3]/35 dark:bg-[#0f2229] dark:text-[#00E5A3]"
        >
          <Lightbulb className="h-4 w-4" />
          <span className={isMyanmar ? "text-mm !leading-none" : ""}>
            {isMyanmar ? "အကြံပြုရန် · Feedback" : "Suggest / Feedback"}
          </span>
        </button>
      </section>

      {/* Filter & Sort Bar */}
      <section className="mt-6 flex flex-col gap-3 rounded-2xl glass-card p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Star Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-bold text-foreground-muted">
            <Filter className="h-3.5 w-3.5" />
            Stars:
          </span>
          {(["all", 5, 4, 3, 2, 1] as const).map((s) => {
            const active = starFilter === s;
            return (
              <button
                key={String(s)}
                type="button"
                onClick={() => setStarFilter(s)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  active
                    ? "brand-gradient-bg text-white shadow-sm"
                    : "glass-pill text-foreground-muted hover:text-foreground"
                }`}
              >
                {s === "all" ? "All" : `${s}★`}
              </button>
            );
          })}
        </div>

        {/* CEFR Level Filter & Sort */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {(["all", ...CEFR_LEVELS] as const).map((lvl) => {
              const active = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-brand-primary text-white"
                      : "glass-pill text-foreground-muted hover:text-foreground"
                  }`}
                >
                  {lvl === "all" ? "All Levels" : lvl}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 border-l border-border pl-2">
            <ArrowDownWideNarrow className="h-3.5 w-3.5 text-foreground-muted" />
            <select
              aria-label="Sort reviews"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "highest")}
              className="rounded-xl border border-border bg-white px-2.5 py-1 text-xs font-bold text-[#1A2E35] focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7]"
            >
              <option value="newest">Newest</option>
              <option value="highest">Highest Rated</option>
            </select>
          </div>
        </div>
      </section>

      {/* Reviews Grid or Skeleton Loaders */}
      <section className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-3xl glass-card p-5"
              >
                <div className="h-4 w-24 rounded bg-slate-300/60 dark:bg-slate-700/60" />
                <div className="mt-4 space-y-2">
                  <div className="h-3 w-full rounded bg-slate-300/50 dark:bg-slate-700/50" />
                  <div className="h-3 w-5/6 rounded bg-slate-300/50 dark:bg-slate-700/50" />
                  <div className="h-3 w-2/3 rounded bg-slate-300/50 dark:bg-slate-700/50" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="rounded-3xl glass-card p-10 text-center">
            <p className="text-sm font-bold text-foreground">
              No reviews match the selected filters yet.
            </p>
            <button
              type="button"
              onClick={() => {
                setStarFilter("all");
                setLevelFilter("all");
              }}
              className="mt-4 rounded-xl px-4 py-2 text-xs font-bold text-white brand-gradient-bg"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredReviews.map((review, idx) => (
              <ReviewCard key={review.id} review={review} index={idx} />
            ))}
          </div>
        )}
      </section>

      <SubmitReviewModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmitted={handleOptimisticAdd}
      />
    </div>
  );
}
