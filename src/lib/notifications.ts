"use client";

import type { UserProgress } from "@/types/lesson";

export type NotificationPermissionState =
  | "default"
  | "granted"
  | "denied"
  | "unsupported";

export interface ReminderPrefs {
  enabled: boolean;
  reminderTime: string; // HH:mm 24-hour format, default "20:00"
  bannerDismissed: boolean;
}

const PROGRESS_STORAGE_KEY = "mingalar-english-progress-v1";
const PREFS_KEY = "mingalar-english-reminder-prefs-v1";
const LAST_NOTIFIED_KEY = "mingalar-english-last-notified-date";

export const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  enabled: false,
  reminderTime: "20:00",
  bannerDismissed: false,
};

let activeReminderTimer: number | null = null;

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getSavedNickname(explicitNickname?: string): string {
  if (typeof explicitNickname === "string" && explicitNickname.trim()) {
    return explicitNickname.trim().slice(0, 20);
  }
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { nickname?: unknown };
        if (typeof parsed.nickname === "string" && parsed.nickname.trim()) {
          return parsed.nickname.trim().slice(0, 20);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }
  return "Friend";
}

export function isNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission(): NotificationPermissionState {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission;
}

export function isIosSafariNotStandalone(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as unknown as { standalone?: boolean }).standalone);
  return isIos && !isStandalone;
}

export function loadReminderPrefs(): ReminderPrefs {
  if (typeof window === "undefined") return DEFAULT_REMINDER_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_REMINDER_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReminderPrefs>;
    return {
      enabled: Boolean(parsed.enabled),
      reminderTime:
        typeof parsed.reminderTime === "string" &&
        /^\d{2}:\d{2}$/.test(parsed.reminderTime)
          ? parsed.reminderTime
          : "20:00",
      bannerDismissed: Boolean(parsed.bannerDismissed),
    };
  } catch {
    return DEFAULT_REMINDER_PREFS;
  }
}

export function saveReminderPrefs(prefs: ReminderPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) return "unsupported";
  try {
    const perm = await Notification.requestPermission();
    return perm;
  } catch {
    return "denied";
  }
}

export function buildStreakReminderCopy(
  streakCount: number,
  nickname?: string
): {
  title: string;
  body: string;
} {
  const safeCount = Math.max(1, streakCount);
  const name = getSavedNickname(nickname);
  return {
    title: `🔥 ${name}, don't lose your ${safeCount}-day streak!`,
    body: `Hey ${name}, you haven't finished today's lesson yet — take 4 minutes now! (${name} ရေ၊ ယနေ့သင်ခန်းစာ မပြီးသေးပါဘူး — ၄ မိနစ်ပဲ အချိန်ပေးလိုက်ပါ!)`,
  };
}

export function buildTestNotificationCopy(nickname?: string): {
  title: string;
  body: string;
} {
  const name = getSavedNickname(nickname);
  return {
    title: `👋 Hi ${name}! Your daily reminders are active.`,
    body: `We'll remind you to keep your learning streak alive, ${name}! (${name} ရေ၊ နေ့စဉ်သတိပေးချက် အသင့်ဖြစ်ပါပြီ!)`,
  };
}

export async function showLocalNotification(options: {
  title: string;
  body: string;
  url?: string;
}): Promise<boolean> {
  if (getNotificationPermission() !== "granted") return false;

  const targetUrl = options.url ?? "/dashboard";

  // Prefer Service Worker notification so tapping focuses/opens /dashboard cleanly
  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && "showNotification" in reg) {
        await reg.showNotification(options.title, {
          body: options.body,
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          tag: "mingalar-streak-reminder",
          data: { url: targetUrl },
        });
        return true;
      }
    } catch {
      // Fallback to Window Notification
    }
  }

  try {
    const notif = new Notification(options.title, {
      body: options.body,
      icon: "/icons/icon-192.png",
      tag: "mingalar-streak-reminder",
    });
    notif.onclick = () => {
      window.focus();
      window.location.href = targetUrl;
    };
    return true;
  } catch {
    return false;
  }
}

export function clearScheduledReminder(): void {
  if (activeReminderTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(activeReminderTimer);
    activeReminderTimer = null;
  }
}

/**
 * Smart Streak Checker:
 * Runs on load or window focus. If streakCount > 0 and user hasn't completed
 * a lesson today (lastActiveDate !== today), schedules a local notification
 * for their preferred reminderTime (default 20:00).
 */
export function runSmartStreakChecker(
  progress: UserProgress,
  prefs?: ReminderPrefs
): void {
  if (typeof window === "undefined") return;
  clearScheduledReminder();

  const activePrefs = prefs ?? loadReminderPrefs();
  if (!activePrefs.enabled) return;
  if (getNotificationPermission() !== "granted") return;

  const today = getTodayISO();
  if (progress.streakCount <= 0) return;
  if (progress.lastActiveDate === today) return;

  // Deduplicate: don't fire twice on the same calendar day
  try {
    if (window.localStorage.getItem(LAST_NOTIFIED_KEY) === today) return;
  } catch {
    // Ignore
  }

  const [hh, mm] = activePrefs.reminderTime.split(":").map(Number);
  const now = new Date();
  const target = new Date();
  target.setHours(Number.isFinite(hh) ? hh : 20, Number.isFinite(mm) ? mm : 0, 0, 0);

  const delayMs = target.getTime() - now.getTime();
  const fireNotification = () => {
    const { title, body } = buildStreakReminderCopy(
      progress.streakCount,
      progress.nickname
    );
    void showLocalNotification({ title, body, url: "/dashboard" }).then((sent) => {
      if (sent) {
        try {
          window.localStorage.setItem(LAST_NOTIFIED_KEY, today);
        } catch {
          // Ignore
        }
      }
    });
  };

  if (delayMs <= 0) {
    // Preferred reminder time already passed today and no lesson done yet
    fireNotification();
  } else {
    activeReminderTimer = window.setTimeout(fireNotification, delayMs);
  }
}

/**
 * OneSignal Background Push Tag Sync Stub:
 * Ready for true closed-browser push once you paste your OneSignal App ID
 * and load the OneSignal Web SDK script.
 * Automated background pushes can use {{nickname}} tag substitution.
 */
interface OneSignalWindow extends Window {
  OneSignalDeferred?: Array<(OneSignal: {
    User?: { addTags?: (tags: Record<string, string>) => void };
  }) => void>;
}

export function syncPushTags(userProgress: UserProgress): void {
  if (typeof window === "undefined") return;
  const tags = {
    nickname: userProgress.nickname,
    last_active_date: userProgress.lastActiveDate ?? "",
    streak_count: String(userProgress.streakCount),
    current_level: userProgress.currentLevel,
  };

  const win = window as OneSignalWindow;
  if (Array.isArray(win.OneSignalDeferred)) {
    win.OneSignalDeferred.push((OneSignal) => {
      OneSignal.User?.addTags?.(tags);
    });
  }
}
