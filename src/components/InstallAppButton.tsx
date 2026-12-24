"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AppIconBadge } from "@/components/Brand";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

// Shared module-level store so SettingsModal receives beforeinstallprompt even if opened later
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedInstalled = false;
let listenersBound = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((cb) => cb());
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as unknown as { standalone?: boolean }).standalone)
  );
}

function detectIosSafari(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari && !detectStandalone();
}

function ensureGlobalListeners() {
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;
  sharedInstalled = detectStandalone();

  window.addEventListener("beforeinstallprompt", (event: Event) => {
    event.preventDefault();
    sharedDeferredPrompt = event as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener("appinstalled", () => {
    sharedInstalled = true;
    sharedDeferredPrompt = null;
    notifySubscribers();
  });

  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  const handleDisplayModeChange = (e: MediaQueryListEvent) => {
    if (e.matches) {
      sharedInstalled = true;
      sharedDeferredPrompt = null;
      notifySubscribers();
    }
  };
  if (typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", handleDisplayModeChange);
  }
}

export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIosSafari, setIsIosSafari] = useState(false);

  useEffect(() => {
    ensureGlobalListeners();

    const sync = () => {
      setDeferredPrompt(sharedDeferredPrompt);
      setIsInstalled(sharedInstalled || detectStandalone());
      setIsIosSafari(detectIosSafari());
    };

    sync();
    subscribers.add(sync);
    return () => {
      subscribers.delete(sync);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "unavailable"
  > => {
    if (!sharedDeferredPrompt) return "unavailable";
    try {
      await sharedDeferredPrompt.prompt();
      const choice = await sharedDeferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        sharedDeferredPrompt = null;
        sharedInstalled = true;
        notifySubscribers();
      }
      return choice.outcome;
    } catch {
      return "unavailable";
    }
  }, []);

  const canInstall = !isInstalled && (Boolean(deferredPrompt) || isIosSafari);

  return {
    deferredPrompt,
    isInstalled,
    isIosSafari,
    canInstall,
    triggerInstall,
  };
}

interface InstallAppButtonProps {
  variant?: "navbar" | "mobile-menu" | "settings";
}

export function InstallAppButton({ variant = "navbar" }: InstallAppButtonProps) {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const { deferredPrompt, isIosSafari, canInstall, triggerInstall } =
    useInstallPrompt();
  const [iosPopoverOpen, setIosPopoverOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!iosPopoverOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIosPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [iosPopoverOpen]);

  if (!canInstall) return null;

  const handleClick = async () => {
    if (deferredPrompt) {
      await triggerInstall();
      return;
    }
    if (isIosSafari) {
      setIosPopoverOpen((prev) => !prev);
    }
  };

  const label = isMyanmar ? "App ထည့်သွင်းမည်" : "Install App";

  return (
    <div ref={containerRef} className="relative">
      {variant === "navbar" && (
        <motion.button
          type="button"
          onClick={handleClick}
          whileHover={{ y: -1, scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          aria-label={label}
          title={label}
          className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-white boss-gradient-bg shadow-sm shadow-rose-500/20 transition-shadow hover:shadow-md hover:shadow-rose-500/30 sm:inline-flex"
        >
          {isIosSafari && !deferredPrompt ? (
            <Smartphone className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Download className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className={isMyanmar ? "text-mm !leading-none" : ""}>
            {label}
          </span>
        </motion.button>
      )}

      {variant === "mobile-menu" && (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white boss-gradient-bg shadow-sm"
        >
          {isIosSafari && !deferredPrompt ? (
            <Smartphone className="h-4 w-4 shrink-0" />
          ) : (
            <Download className="h-4 w-4 shrink-0" />
          )}
          <span className={isMyanmar ? "text-mm" : ""}>{label}</span>
        </button>
      )}

      {variant === "settings" && (
        <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-border p-4">
          <div className="flex items-center gap-3">
            <AppIconBadge size="md" />
            <div>
              <div
                className={`text-sm font-semibold text-foreground ${
                  isMyanmar ? "text-mm" : ""
                }`}
              >
                {isMyanmar ? "Lingo MM App ထည့်သွင်းရန်" : "Install Lingo MM App"}
              </div>
              <div
                className={`text-xs text-foreground-muted ${
                  isMyanmar ? "text-mm" : ""
                }`}
              >
                {isMyanmar
                  ? "ဖုန်း Home Screen မှ တိုက်ရိုက်ဖွင့်သုံးနိုင်ပါသည်"
                  : "Launch faster from your home screen with offline support"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClick}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white boss-gradient-bg shadow-sm transition-transform hover:-translate-y-0.5"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        </div>
      )}

      {/* iOS Safari Bilingual Instruction Popover */}
      <AnimatePresence>
        {iosPopoverOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            role="dialog"
            aria-label="Install on iPhone or iPad"
            className={`z-[130] w-72 rounded-2xl glass-card p-4 shadow-xl ${
              variant === "navbar"
                ? "absolute right-0 top-full mt-2"
                : "mt-2 w-full"
            }`}
            style={{ borderColor: "var(--skill-foundation-border)" }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-skill-foundation">
                <Share className="h-3.5 w-3.5 shrink-0" />
                <span>iOS Safari</span>
              </div>
              <button
                type="button"
                onClick={() => setIosPopoverOpen(false)}
                aria-label="Close instructions"
                className="flex h-6 w-6 items-center justify-center rounded-full glass-pill text-foreground-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2 text-xs font-semibold leading-relaxed text-foreground">
              Tap the Share button → Add to Home Screen
            </p>
            <p className="mt-1 text-xs leading-relaxed text-foreground-muted text-mm">
              (Share ခလုတ်ကိုနှိပ်ပြီး Add to Home Screen ကို ရွေးပါ)
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
