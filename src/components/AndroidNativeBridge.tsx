"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";

/**
 * Native Android integration layer for Lingo MM:
 * - Hardware Back Button navigation (goes back through routes, exits cleanly at root)
 * - StatusBar color synced to light (#006D77) and dark (#1A2E35) themes
 * - Clean SplashScreen dismissal after hydration
 */
export function AndroidNativeBridge() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const syncStatusBar = async () => {
      try {
        const isDark = document.documentElement.classList.contains("dark");
        await StatusBar.setOverlaysWebView({ overlay: false });
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({
          color: isDark ? "#1A2E35" : "#006D77",
        });
      } catch {
        // Ignore if StatusBar plugin is unavailable in a preview container
      }
    };

    syncStatusBar();
    SplashScreen.hide().catch(() => {});

    // Watch for theme class changes on <html>
    const observer = new MutationObserver(() => {
      syncStatusBar();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // Handle Android hardware Back Button
    const backListenerPromise = App.addListener("backButton", ({ canGoBack }) => {
      const path = window.location.pathname;
      const isRoot = path === "/" || path === "/dashboard" || path === "/dashboard/";
      if (!isRoot && (canGoBack || window.history.length > 1)) {
        window.history.back();
      } else {
        App.exitApp();
      }
    });

    return () => {
      observer.disconnect();
      backListenerPromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, []);

  return null;
}
