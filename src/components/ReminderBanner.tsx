"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Share, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useUserStore } from "@/store/useUserStore";
import {
  getNotificationPermission,
  isIosSafariNotStandalone,
  loadReminderPrefs,
  requestNotificationPermission,
  runSmartStreakChecker,
  saveReminderPrefs,
  type NotificationPermissionState,
} from "@/lib/notifications";

export function ReminderBanner() {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const { progress, hydrated } = useUserStore();

  const [permission, setPermission] =
    useState<NotificationPermissionState>("unsupported");
  const [dismissed, setDismissed] = useState(true);
  const [iosTip, setIosTip] = useState(false);

  useEffect(() => {
    setPermission(getNotificationPermission());
    setIosTip(isIosSafariNotStandalone());
    const prefs = loadReminderPrefs();
    setDismissed(prefs.bannerDismissed);
  }, []);

  const hasCompletedOneLesson = hydrated && progress.completedLessons.length >= 1;
  const shouldShow =
    hasCompletedOneLesson && !dismissed && (permission === "default" || iosTip);

  const handleDismiss = () => {
    const prefs = loadReminderPrefs();
    saveReminderPrefs({ ...prefs, bannerDismissed: true });
    setDismissed(true);
  };

  const handleEnable = async () => {
    const perm = await requestNotificationPermission();
    setPermission(perm);
    if (perm === "granted") {
      const prefs = loadReminderPrefs();
      const updated = { ...prefs, enabled: true, bannerDismissed: true };
      saveReminderPrefs(updated);
      runSmartStreakChecker(progress, updated);
      setDismissed(true);
    }
  };

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10, height: 0 }}
          transition={{ duration: 0.25 }}
          className="mb-6 overflow-hidden rounded-3xl border p-4 glass-card sm:px-6"
          style={{ borderColor: "var(--skill-foundation-border)" }}
        >
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: "var(--skill-foundation-soft)",
                  color: "var(--skill-foundation)",
                }}
              >
                {iosTip ? (
                  <Share className="h-4.5 w-4.5" />
                ) : (
                  <Bell className="h-4.5 w-4.5" />
                )}
              </span>

              <div>
                <h3
                  className={`text-sm font-extrabold text-foreground ${
                    isMyanmar ? "text-mm" : ""
                  }`}
                >
                  {isMyanmar
                    ? "နေ့စဉ် သတိပေးချက် ဖွင့်ထားမလား?"
                    : "Enable Daily Reminders"}
                </h3>
                {iosTip ? (
                  <p className="mt-0.5 text-xs text-foreground-muted">
                    Tap Share → Add to Home Screen to enable streak notifications
                    on iPhone.
                  </p>
                ) : (
                  <p
                    className={`mt-0.5 text-xs text-foreground-muted ${
                      isMyanmar ? "text-mm" : ""
                    }`}
                  >
                    {isMyanmar
                      ? "ဆက်တိုက်ရက်မှတ်တမ်း မပြတ်စေရန် ည ၈:၀၀ နာရီတွင် သတိပေးချက် လက်ခံရယူပါ။"
                      : "Protect your streak with a gentle 8:00 PM nudge whenever you haven't finished today's lesson."}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              {!iosTip && (
                <button
                  type="button"
                  onClick={handleEnable}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white boss-gradient-bg shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  {isMyanmar ? "ဖွင့်မည်" : "Enable Reminders"}
                </button>
              )}
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss reminder banner"
                className="flex h-8 w-8 items-center justify-center rounded-full glass-pill text-foreground-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
