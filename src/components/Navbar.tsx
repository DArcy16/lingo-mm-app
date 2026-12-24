"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Flame,
  LayoutDashboard,
  Map,
  Menu,
  Moon,
  RotateCcw,
  Settings,
  Star,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useUserStore } from "@/store/useUserStore";
import { COPY } from "@/lib/i18n";
import { LogoFull } from "@/components/Brand";
import { SettingsModal } from "@/components/SettingsModal";
import { InstallAppButton } from "@/components/InstallAppButton";

export function Navbar() {
  const pathname = usePathname();
  const { lang, setLang, theme, toggleTheme, mounted } = useApp();
  const { progress, nickname, isHydrated } = useUserStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const t = COPY[lang];
  const isMyanmar = lang === "mm";
  const streakDisplay = isHydrated ? progress.streakCount : 0;
  const showGreeting = isHydrated && nickname.trim().length > 0;

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/dashboard#roadmap", label: t.nav.roadmap, icon: Map },
    { href: "/review", label: t.nav.dailyReview, icon: RotateCcw },
    { href: "/reviews", label: t.nav.reviews, icon: Star },
  ];

  const isActive = (href: string) => {
    const base = href.split("#")[0];
    if (base === "/") return pathname === "/";
    if (href.includes("#")) return false;
    return pathname?.startsWith(base);
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full glass-nav">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          {/* Lingo MM Brand Logo (linked to /dashboard) */}
          <Link
            href="/dashboard"
            className="group flex shrink-0 items-center focus:outline-none"
            aria-label="Lingo MM Dashboard"
          >
            <motion.span
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 360, damping: 22 }}
              className="inline-flex items-center"
            >
              <LogoFull showBadge size="sm" />
            </motion.span>
          </Link>

          {/* Desktop Nav Links */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 rounded-2xl p-1 glass-pill md:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                    isMyanmar ? "text-mm !py-1.5" : ""
                  } ${
                    active
                      ? "text-foreground"
                      : "text-foreground-muted hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="activeNavPill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-xl bg-white/90 shadow-sm dark:bg-slate-800/90"
                    />
                  )}
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span className="whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* User Nickname Greeting Pill */}
            {showGreeting && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title={isMyanmar ? "အမည်ပြင်ဆင်ရန်" : "Edit nickname in Settings"}
                className="hidden max-w-[140px] items-center gap-1.5 truncate rounded-full px-3 py-1.5 text-xs font-bold glass-pill text-foreground transition-colors hover:border-brand-accent/40 xl:inline-flex"
              >
                <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-brand-primary/15 text-brand-primary dark:bg-brand-accent/20 dark:text-brand-highlight">
                  <UserRound className="h-3 w-3" />
                </span>
                <span className={`truncate ${isMyanmar ? "text-mm !leading-none" : ""}`}>
                  {isMyanmar ? `မင်္ဂလာပါ ${nickname}` : `Hi, ${nickname}`}
                </span>
              </button>
            )}

            {/* PWA Install App Pill */}
            <InstallAppButton variant="navbar" />

            {/* Streak Pill */}
            <motion.div
              whileHover={{ y: -1, scale: 1.02 }}
              className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold sm:flex"
              style={{
                backgroundColor: "var(--skill-foundation-soft)",
                border: "1px solid var(--skill-foundation-border)",
                color: "var(--skill-foundation)",
              }}
              title={t.nav.streak}
            >
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{streakDisplay}</span>
              <span className={isMyanmar ? "text-mm !leading-none" : ""}>
                {t.nav.days}
              </span>
            </motion.div>

            {/* EN / MM Language Toggle */}
            <div
              role="group"
              aria-label={t.nav.toggleLang}
              className="flex items-center rounded-full p-0.5 glass-pill"
            >
              {(["en", "mm"] as const).map((code) => {
                const selected = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLang(code)}
                    className={`relative rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide transition-colors ${
                      selected
                        ? "text-white"
                        : "text-foreground-muted hover:text-foreground"
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="activeLangPill"
                        transition={{ type: "spring", stiffness: 420, damping: 30 }}
                        className="absolute inset-0 -z-10 rounded-full brand-gradient-bg"
                      />
                    )}
                    {code === "en" ? "EN" : "MM"}
                  </button>
                );
              })}
            </div>

            {/* Settings & Backup Modal Trigger */}
            <motion.button
              type="button"
              onClick={() => setSettingsOpen(true)}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              aria-label={isMyanmar ? "ဆက်တင်" : "Open settings and backup"}
              title={isMyanmar ? "ဆက်တင်နှင့် အရန်သိမ်းဆည်းမှု" : "Settings & Backup"}
              className="flex h-9 w-9 items-center justify-center rounded-full glass-pill text-foreground-muted transition-colors hover:text-foreground"
            >
              <Settings className="h-4 w-4" strokeWidth={2} />
            </motion.button>

            {/* Theme Toggle */}
            <motion.button
              type="button"
              onClick={toggleTheme}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              aria-label={t.nav.toggleTheme}
              title={t.nav.toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-full glass-pill text-foreground-muted transition-colors hover:text-foreground"
            >
              {mounted && theme === "light" ? (
                <Moon className="h-4 w-4" strokeWidth={2} />
              ) : (
                <Sun className="h-4 w-4" strokeWidth={2} />
              )}
            </motion.button>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full glass-pill text-foreground md:hidden"
            >
              {mobileOpen ? (
                <X className="h-4.5 w-4.5" />
              ) : (
                <Menu className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="overflow-hidden border-t border-border md:hidden"
            >
              <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-4 py-3">
                {showGreeting && (
                  <div className="mb-1 flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold glass-pill text-foreground">
                    <UserRound className="h-3.5 w-3.5 text-brand-primary dark:text-brand-highlight" />
                    <span className={isMyanmar ? "text-mm" : ""}>
                      {isMyanmar ? `မင်္ဂလာပါ၊ ${nickname}` : `Welcome back, ${nickname}`}
                    </span>
                  </div>
                )}

                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                        isMyanmar ? "text-mm" : ""
                      } ${
                        active
                          ? "bg-white/85 text-foreground shadow-sm dark:bg-slate-800/80"
                          : "text-foreground-muted hover:bg-surface-muted hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}

                <div className="mt-1 flex flex-col gap-2 sm:hidden">
                  <InstallAppButton variant="mobile-menu" />
                </div>

                <div
                  className="mt-1 flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold sm:hidden"
                  style={{
                    backgroundColor: "var(--skill-foundation-soft)",
                    border: "1px solid var(--skill-foundation-border)",
                    color: "var(--skill-foundation)",
                  }}
                >
                  <span className={isMyanmar ? "text-mm" : ""}>
                    {t.nav.streak}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 fill-current" />
                    {streakDisplay} {t.nav.days}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
