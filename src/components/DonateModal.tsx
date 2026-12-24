"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Coffee,
  Copy,
  Download,
  Heart,
  QrCode,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PAYMENT_METHODS, type PaymentMethod } from "@/data/donateConfig";

// Lightweight global trigger so Navbar, Footer, and SettingsModal share one DonateModal instance
const donateListeners = new Set<(open: boolean) => void>();

export function openDonateModal() {
  donateListeners.forEach((cb) => cb(true));
}

export function closeDonateModal() {
  donateListeners.forEach((cb) => cb(false));
}

interface DonateModalProps {
  open: boolean;
  onClose: () => void;
}

export function DonateModal({ open, onClose }: DonateModalProps) {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";

  const [selectedId, setSelectedId] = useState<string>(
    PAYMENT_METHODS[0]?.id ?? "kbzpay"
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [missingQrMap, setMissingQrMap] = useState<Record<string, boolean>>({});

  const selected: PaymentMethod =
    PAYMENT_METHODS.find((m) => m.id === selectedId) ?? PAYMENT_METHODS[0];

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const handleCopyAccount = async (method: PaymentMethod) => {
    const cleanNumber = method.accountNumber.trim();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(cleanNumber);
      } else {
        const ta = document.createElement("textarea");
        ta.value = cleanNumber;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      setCopiedId(method.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === method.id ? null : current));
      }, 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const isCopied = copiedId === selected.id;
  const isQrMissing = Boolean(missingQrMap[selected.id]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="donate-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-md"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl glass-card p-6 sm:p-7 shadow-2xl"
            style={{ borderColor: `${selected.accentColor}45` }}
          >
            {/* Dynamic accent ambient glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full opacity-20 blur-3xl transition-colors duration-300"
              style={{ backgroundColor: selected.accentColor }}
            />

            {/* Header */}
            <div className="relative flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-md transition-colors duration-300"
                  style={{ backgroundColor: selected.accentColor }}
                >
                  <Heart className="h-5 w-5 fill-current" />
                </span>
                <div>
                  <h2
                    id="donate-modal-title"
                    className={`text-xl font-extrabold tracking-tight text-foreground ${
                      isMyanmar ? "text-mm" : ""
                    }`}
                  >
                    {isMyanmar ? "ကူညီပံ့ပိုးရန် · Support Us" : "Support Lingo MM"}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-foreground-muted">
                    Thank you for helping keep Lingo MM free and growing for Myanmar learners!
                  </p>
                  <p className="mt-0.5 text-xs text-foreground-muted text-mm">
                    မြန်မာလေ့လာသူများအတွက် အခမဲ့သင်ခန်းစာများ ဆက်လက်ဖန်တီးနိုင်ရန် ကူညီပံ့ပိုးပေးတဲ့အတွက် ကျေးဇူးအများကြီးတင်ပါတယ်။
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close support modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full glass-pill text-foreground-muted transition-colors hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Payment Type Selector Pills */}
            <div
              role="tablist"
              aria-label="Payment methods"
              className="relative mt-5 flex flex-wrap gap-2"
            >
              {PAYMENT_METHODS.map((method) => {
                const active = method.id === selected.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedId(method.id)}
                    className={`relative flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition-all ${
                      active
                        ? "text-white shadow-md"
                        : "glass-pill text-foreground-muted hover:text-foreground"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: method.accentColor,
                            boxShadow: `0 6px 18px -4px ${method.accentColor}66`,
                          }
                        : undefined
                    }
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: active ? "#ffffff" : method.accentColor,
                      }}
                    />
                    <span>{method.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Animated Selected Payment Details Card */}
            <div className="mt-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selected.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="rounded-2xl border p-5 transition-colors"
                  style={{
                    borderColor: `${selected.accentColor}45`,
                    backgroundColor: `${selected.accentColor}0D`,
                  }}
                >
                  {/* Method Header Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white"
                      style={{ backgroundColor: selected.accentColor }}
                    >
                      <Coffee className="h-3.5 w-3.5" />
                      {selected.name}
                    </span>
                    <span className="text-[11px] font-semibold text-foreground-muted">
                      Scan QR or Copy Account
                    </span>
                  </div>

                  {/* High-Contrast White QR Code Card */}
                  <div className="mt-4 flex flex-col items-center">
                    <div className="flex h-52 w-52 items-center justify-center overflow-hidden rounded-2xl bg-white p-3.5 shadow-md ring-1 ring-slate-200">
                      {!isQrMissing ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selected.qrImagePath}
                          alt={`${selected.name} QR Code`}
                          onError={() =>
                            setMissingQrMap((prev) => ({
                              ...prev,
                              [selected.id]: true,
                            }))
                          }
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-3 text-center">
                          <QrCode
                            className="h-12 w-12"
                            style={{ color: selected.accentColor }}
                          />
                          <p className="mt-2 text-xs font-bold text-slate-700">
                            {selected.name} QR Placeholder
                          </p>
                          <p className="mt-1 break-all rounded-md bg-slate-200/80 px-2 py-1 font-mono text-[10px] text-slate-600">
                            public{selected.qrImagePath}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Save / Download QR Button */}
                    <a
                      href={selected.qrImagePath}
                      download={`${selected.id}-qr.png`}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5"
                      style={{ backgroundColor: selected.accentColor }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span className={isMyanmar ? "text-mm !leading-none" : ""}>
                        {isMyanmar ? "QR ပုံသိမ်းမည် (Download QR)" : "Download QR"}
                      </span>
                    </a>
                  </div>

                  {/* Account Name & Account Number with One-Click Copy */}
                  <div className="mt-5 space-y-2.5 rounded-2xl bg-surface-elevated p-3.5 border border-border">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-foreground-muted">
                        {isMyanmar ? "အကောင့်အမည်" : "Account Name"}
                      </span>
                      <span className="text-sm font-bold text-foreground">
                        {selected.accountName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-foreground-muted">
                          {isMyanmar ? "အကောင့် / ဖုန်းနံပါတ်" : "Account / Phone"}
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-extrabold tracking-wide text-foreground">
                          {selected.accountNumber}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyAccount(selected)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                          isCopied
                            ? "bg-emerald-500 text-white shadow-sm"
                            : "glass-pill text-foreground hover:bg-surface-muted"
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Copied! ✓</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>{isMyanmar ? "ကူးယူမည်" : "Copy"}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Optional Burmese Note */}
                  {selected.noteMm && (
                    <p className="mt-3 rounded-xl bg-surface-elevated px-3 py-2 text-center text-xs font-medium text-foreground-muted text-mm">
                      💡 {selected.noteMm}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Mounted once in RootLayout so any Donate CTA (Navbar, Footer, SettingsModal)
 * can open the modal via openDonateModal().
 */
export function GlobalDonateModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    donateListeners.add(setOpen);
    return () => {
      donateListeners.delete(setOpen);
    };
  }, []);

  return <DonateModal open={open} onClose={() => setOpen(false)} />;
}
