"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, XCircle } from "lucide-react";

interface ExerciseDrawerProps {
  open: boolean;
  isCorrect: boolean;
  titleEn?: string;
  feedbackEn: string;
  feedbackMm: string;
  showMm: boolean;
  willRetry?: boolean;
  children?: React.ReactNode;
}

export function ExerciseDrawer({
  open,
  isCorrect,
  titleEn,
  feedbackEn,
  feedbackMm,
  showMm,
  willRetry,
  children,
}: ExerciseDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 22, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className={`mt-5 overflow-hidden rounded-2xl border p-4 sm:p-5 ${
            isCorrect
              ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-900 dark:text-emerald-100"
              : "border-orange-500/40 bg-orange-500/12 text-orange-950 dark:text-orange-100"
          }`}
        >
          <div className="flex items-start gap-3">
            {isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-orange-500" />
            )}
            <div className="flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-extrabold">
                  {titleEn ?? (isCorrect ? "Correct!" : "Not quite yet")}
                </p>
                {willRetry && !isCorrect && (
                  <span className="rounded-full bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-200">
                    Added to retry queue
                  </span>
                )}
              </div>
              <p className="text-sm opacity-95 leading-relaxed">{feedbackEn}</p>
              {showMm && feedbackMm && (
                <p className="pt-0.5 text-sm font-medium text-mm opacity-90">
                  {feedbackMm}
                </p>
              )}
              {children}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
