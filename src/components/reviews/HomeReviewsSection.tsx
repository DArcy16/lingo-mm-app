"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, MessageSquarePlus, Star } from "lucide-react";
import { useApp } from "@/context/AppContext";
import type { ReviewsSummary, UserReview } from "@/types/review";
import { computeReviewsSummary, fetchReviews } from "@/lib/reviewsApi";
import { STARTER_REVIEWS } from "@/data/reviewsConfig";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import { SubmitReviewModal } from "@/components/reviews/SubmitReviewModal";

export function HomeReviewsSection() {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";

  const [summary, setSummary] = useState<ReviewsSummary>(() =>
    computeReviewsSummary(STARTER_REVIEWS, "starter")
  );
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchReviews().then((data) => {
      if (active) setSummary(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleOptimisticAdd = (newReview: UserReview) => {
    setSummary((prev) =>
      computeReviewsSummary([newReview, ...prev.reviews], prev.source)
    );
  };

  const featured = summary.reviews.slice(0, 6);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3.5 py-1 text-xs font-extrabold text-amber-600 dark:text-amber-400">
            <Star className="h-3.5 w-3.5 fill-current" />
            <span>
              {summary.averageRating.toFixed(1)} / 5.0 · {summary.totalCount}{" "}
              {isMyanmar ? "သုံးသပ်ချက်" : "Reviews"}
            </span>
          </div>

          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            What Myanmar Learners Say
          </h2>
          <p className="mt-1 text-base font-semibold text-brand-primary dark:text-brand-highlight text-mm">
            မြန်မာကျောင်းသားများ၏ သုံးသပ်ချက်များ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-extrabold text-white brand-gradient-bg shadow-md"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span className={isMyanmar ? "text-mm !leading-none" : ""}>
              {isMyanmar ? "သုံးသပ်ချက်ရေးရန်" : "Write a Review"}
            </span>
          </motion.button>

          <Link
            href="/reviews"
            className="inline-flex items-center gap-1.5 rounded-2xl px-5 py-3 text-sm font-bold glass-pill text-foreground transition-transform hover:-translate-y-0.5"
          >
            <span className={isMyanmar ? "text-mm !leading-none" : ""}>
              {isMyanmar ? "အားလုံးကြည့်ရန်" : "View All Reviews"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Top 6 Featured Reviews Grid */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {featured.map((review, idx) => (
          <ReviewCard key={review.id} review={review} index={idx} />
        ))}
      </div>

      <SubmitReviewModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmitted={handleOptimisticAdd}
      />
    </section>
  );
}
