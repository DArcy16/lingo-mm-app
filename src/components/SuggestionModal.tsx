"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  BookOpen,
  Bug,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useUserStore } from "@/store/useUserStore";
import type { CEFRLevel } from "@/types/lesson";
import type { SuggestionCategory } from "@/types/suggestion";
import {
  getSuggestionCooldownStatus,
  submitSuggestion,
} from "@/lib/suggestionsApi";

const suggestionListeners = new Set<(open: boolean) => void>();

export function openSuggestionModal() {
  suggestionListeners.forEach((cb) => cb(true));
}

export function closeSuggestionModal() {
  suggestionListeners.forEach((cb) => cb(false));
}

const LEVELS: CEFRLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

const CATEGORIES: Array<{
  id: SuggestionCategory;
  emoji: string;
  labelEn: string;
  labelMm: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "feature",
    emoji: "✨",
    labelEn: "Feature Idea",
    labelMm: "အင်္ဂါရပ်အသစ်",
    icon: Sparkles,
  },
  {
    id: "lesson_topic",
    emoji: "📚",
    labelEn: "Lesson / Vocab Request",
    labelMm: "သင်ခန်းစာတောင်းဆိုရန်",
    icon: BookOpen,
  },
  {
    id: "bug",
    emoji: "🐛",
    labelEn: "Bug Report",
    labelMm: "အမှားအယွင်းသတင်းပို့ရန်",
    icon: Bug,
  },
  {
    id: "other",
    emoji: "💬",
    labelEn: "Other",
    labelMm: "အခြား",
    icon: MessageCircle,
  },
];

const MIN_MSG = 10;
const MAX_MSG = 500;

interface SuggestionModalProps {
  open: boolean;
  onClose: () => void;
}

export function SuggestionModal({ open, onClose }: SuggestionModalProps) {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const { nickname, progress } = useUserStore();

  const [category, setCategory] = useState<SuggestionCategory>("feature");
  const [name, setName] = useState("");
  const [level, setLevel] = useState<CEFRLevel>("A1");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentOk, setSentOk] = useState(false);
  const [cooldownMins, setCooldownMins] = useState(0);

  useEffect(() => {
    if (!open) return;
    setCategory("feature");
    setName(nickname || "");
    setLevel(progress.currentLevel);
    setMessage("");
    setContact("");
    setError(null);
    setSentOk(false);
    const cd = getSuggestionCooldownStatus();
    setCooldownMins(cd.onCooldown ? cd.remainingMinutes : 0);
  }, [open, nickname, progress.currentLevel]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const trimmedMsg = message.trim();
  const canSubmit =
    !submitting &&
    cooldownMins === 0 &&
    name.trim().length > 0 &&
    trimmedMsg.length >= MIN_MSG &&
    trimmedMsg.length <= MAX_MSG;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);

    const res = await submitSuggestion({
      type: "suggestion",
      name: name.trim(),
      level,
      category,
      message: trimmedMsg,
      contact: contact.trim() || undefined,
      pageUrl: typeof window !== "undefined" ? window.location.href : undefined,
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Could not send your suggestion.");
      return;
    }

    setSentOk(true);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="suggestion-modal-title"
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
                  id="suggestion-modal-title"
                  className="text-xl font-extrabold tracking-tight text-foreground"
                >
                  Share Your Suggestion
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-brand-primary dark:text-brand-highlight text-mm">
                  အကြံပြုချက် ပေးပို့ရန်
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close suggestion modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full glass-pill text-foreground-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {sentOk ? (
              <div className="py-8 text-center">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 280, damping: 18 }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-highlight/20 text-brand-primary dark:text-brand-highlight"
                >
                  <CheckCircle2 className="h-9 w-9" />
                </motion.div>
                <h3 className="mt-4 text-lg font-extrabold text-foreground">
                  Thank you! Your suggestion has been sent.
                </h3>
                <p className="mt-1.5 text-sm text-foreground-muted text-mm">
                  ကျေးဇူးတင်ပါတယ်! သင့်အကြံပြုချက်ကို လက်ခံရရှိပါပြီ။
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
                {cooldownMins > 0 && (
                  <div className="flex items-start gap-2 rounded-2xl bg-amber-500/12 p-3.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      You recently sent a suggestion. Please wait about{" "}
                      {cooldownMins} min before submitting another.
                    </span>
                  </div>
                )}

                {/* Category Selector Pills */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-foreground-muted">
                    {isMyanmar ? "အမျိုးအစား ရွေးချယ်ပါ" : "Category"}
                  </label>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {CATEGORIES.map((cat) => {
                      const active = category === cat.id;
                      return (
                        <motion.button
                          key={cat.id}
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setCategory(cat.id)}
                          className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                            active
                              ? "border-brand-accent bg-brand-accent/15 text-foreground ring-2 ring-brand-accent/25"
                              : "border-border glass-pill text-foreground-muted hover:border-brand-accent/40 hover:text-foreground"
                          }`}
                        >
                          <span className="text-base leading-none">{cat.emoji}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-extrabold text-foreground">
                              {cat.labelEn}
                            </span>
                            <span className="block truncate text-[11px] text-foreground-muted text-mm !leading-snug">
                              {cat.labelMm}
                            </span>
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Nickname & Level Row */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="suggestion-name-input"
                      className="block text-xs font-bold text-foreground-muted"
                    >
                      {isMyanmar ? "သင့်အမည်" : "Your Name"}
                    </label>
                    <input
                      id="suggestion-name-input"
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
                      htmlFor="suggestion-level-select"
                      className="block text-xs font-bold text-foreground-muted"
                    >
                      {isMyanmar ? "CEFR အဆင့်" : "Level"}
                    </label>
                    <select
                      id="suggestion-level-select"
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

                {/* Suggestion Textarea */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="suggestion-message-input"
                      className="text-xs font-bold text-foreground-muted"
                    >
                      {isMyanmar ? "အကြံပြုချက် / အသေးစိတ်" : "Your Suggestion"}
                    </label>
                    <span
                      className={`text-[11px] font-semibold ${
                        trimmedMsg.length < MIN_MSG
                          ? "text-foreground-muted"
                          : "text-brand-primary dark:text-brand-highlight"
                      }`}
                    >
                      {message.length}/{MAX_MSG}
                    </span>
                  </div>
                  <textarea
                    id="suggestion-message-input"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, MAX_MSG))}
                    maxLength={MAX_MSG}
                    placeholder="Tell us your feature idea, lesson topic request, or bug details... (သင့်အကြံပြုချက် သို့မဟုတ် တောင်းဆိုလိုသော သင်ခန်းစာအကြောင်း ရေးပေးပါ...)"
                    className="mt-1.5 w-full rounded-2xl border border-border bg-white p-3.5 text-sm font-medium leading-relaxed text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7] text-mm"
                  />
                  <p className="mt-1 text-[11px] text-foreground-muted">
                    Minimum {MIN_MSG} characters (English or Myanmar Unicode).
                  </p>
                </div>

                {/* Optional Contact */}
                <div>
                  <label
                    htmlFor="suggestion-contact-input"
                    className="block text-xs font-bold text-foreground-muted"
                  >
                    {isMyanmar
                      ? "ဆက်သွယ်ရန် Email သို့မဟုတ် Telegram (မဖြစ်မနေမဟုတ်ပါ)"
                      : "Contact — Email or Telegram (Optional)"}
                  </label>
                  <input
                    id="suggestion-contact-input"
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value.slice(0, 80))}
                    maxLength={80}
                    placeholder="e.g., @username or you@email.com"
                    className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7]"
                  />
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
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span className={isMyanmar ? "text-mm !leading-none" : ""}>
                        {isMyanmar ? "အကြံပြုချက် ပေးပို့မည်" : "Send Suggestion"}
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

export function GlobalSuggestionModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    suggestionListeners.add(setOpen);
    return () => {
      suggestionListeners.delete(setOpen);
    };
  }, []);

  return <SuggestionModal open={open} onClose={() => setOpen(false)} />;
}
