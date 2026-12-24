"use client";

import { useEffect } from "react";
import { useUserStore } from "@/store/useUserStore";
import {
  clearScheduledReminder,
  registerServiceWorker,
  runSmartStreakChecker,
  syncPushTags,
} from "@/lib/notifications";

export function PwaManager() {
  const { progress, isHydrated } = useUserStore();

  // Register lightweight Service Worker on client mount
  useEffect(() => {
    void registerServiceWorker();
  }, []);

  // Run Smart Streak Checker on load, progress updates, and window focus
  useEffect(() => {
    if (!isHydrated) return;

    runSmartStreakChecker(progress);
    syncPushTags(progress);

    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        runSmartStreakChecker(progress);
      }
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);

    return () => {
      clearScheduledReminder();
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [
    isHydrated,
    progress,
    progress.nickname,
    progress.streakCount,
    progress.lastActiveDate,
    progress.currentLevel,
  ]);

  return null;
}
