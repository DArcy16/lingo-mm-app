"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  HandHeart,
  Languages,
  Lightbulb,
  RotateCcw,
  Send,
  Share,
  Sparkles,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useUserStore } from "@/store/useUserStore";
import { InstallAppButton } from "@/components/InstallAppButton";
import { openDonateModal } from "@/components/DonateModal";
import { openSuggestionModal } from "@/components/SuggestionModal";
import {
  buildTestNotificationCopy,
  clearScheduledReminder,
  getNotificationPermission,
  isIosSafariNotStandalone,
  loadReminderPrefs,
  requestNotificationPermission,
  runSmartStreakChecker,
  saveReminderPrefs,
  showLocalNotification,
  type NotificationPermissionState,
  type ReminderPrefs,
} from "@/lib/notifications";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const TIME_PRESETS = [
  { label: "7:00 PM", value: "19:00" },
  { label: "8:00 PM", value: "20:00" },
  { label: "9:00 PM", value: "21:00" },
];

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { lang } = useApp();
  const isMyanmar = lang === "mm";
  const {
    progress,
    nickname,
    setNickname,
    dueSrsItems,
    toggleMmAssist,
    downloadProgressJson,
    importProgressJson,
    resetProgress,
  } = useUserStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState("");

  const [reminderPrefs, setReminderPrefs] = useState<ReminderPrefs>({
    enabled: false,
    reminderTime: "20:00",
    bannerDismissed: false,
  });
  const [notifPerm, setNotifPerm] =
    useState<NotificationPermissionState>("default");
  const [iosTip, setIosTip] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNicknameDraft(nickname);
    setReminderPrefs(loadReminderPrefs());
    setNotifPerm(getNotificationPermission());
    setIosTip(isIosSafariNotStandalone());
  }, [open, nickname]);

  const handleSaveNickname = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nicknameDraft.trim().slice(0, 20);
    if (!cleaned) {
      setFeedback({
        type: "error",
        text: isMyanmar
          ? "အမည်တစ်ခု ထည့်သွင်းပေးပါ။"
          : "Please enter a nickname.",
      });
      return;
    }
    setNickname(cleaned);
    setNicknameDraft(cleaned);
    setFeedback({
      type: "success",
      text: isMyanmar
        ? `အမည်ကို "${cleaned}" ဟု ပြောင်းလဲသိမ်းဆည်းပြီးပါပြီ။`
        : `Nickname updated to "${cleaned}".`,
    });
  };

  const handleToggleReminders = async () => {
    setFeedback(null);
    if (!reminderPrefs.enabled) {
      let perm = getNotificationPermission();
      if (perm === "default") {
        perm = await requestNotificationPermission();
        setNotifPerm(perm);
      }
      if (perm !== "granted") {
        setFeedback({
          type: "error",
          text:
            perm === "unsupported"
              ? "Notifications are not supported in this browser."
              : "Notification permission is blocked. Please allow notifications in your browser settings.",
        });
        return;
      }
      const next = { ...reminderPrefs, enabled: true };
      setReminderPrefs(next);
      saveReminderPrefs(next);
      runSmartStreakChecker(progress, next);
      setFeedback({
        type: "success",
        text: isMyanmar
          ? "နေ့စဉ် သတိပေးချက် ဖွင့်လိုက်ပါပြီ။"
          : "Daily streak reminders enabled.",
      });
    } else {
      const next = { ...reminderPrefs, enabled: false };
      setReminderPrefs(next);
      saveReminderPrefs(next);
      clearScheduledReminder();
    }
  };

  const handleTimeChange = (timeValue: string) => {
    const next = { ...reminderPrefs, reminderTime: timeValue };
    setReminderPrefs(next);
    saveReminderPrefs(next);
    if (next.enabled) {
      runSmartStreakChecker(progress, next);
    }
  };

  const handleSendTest = async () => {
    setFeedback(null);
    let perm = getNotificationPermission();
    if (perm === "default") {
      perm = await requestNotificationPermission();
      setNotifPerm(perm);
    }
    if (perm !== "granted") {
      setFeedback({
        type: "error",
        text: "Please allow browser notifications first to send a test alert.",
      });
      return;
    }
    const { title, body } = buildTestNotificationCopy(progress.nickname);
    const sent = await showLocalNotification({
      title,
      body,
      url: "/dashboard",
    });
    setFeedback(
      sent
        ? {
            type: "success",
            text: isMyanmar
              ? "စမ်းသပ်သတိပေးချက် ပေးပို့ပြီးပါပြီ။"
              : "Test notification sent!",
          }
        : {
            type: "error",
            text: "Could not display notification in this environment.",
          }
    );
  };

  const handleImportClick = () => {
    setFeedback(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      const result = importProgressJson(content);
      if (result.ok) {
        setFeedback({
          type: "success",
          text: isMyanmar
            ? "တိုးတက်မှုမှတ်တမ်းကို အောင်မြင်စွာ ပြန်သွင်းပြီးပါပြီ။"
            : "Progress imported successfully.",
        });
      } else {
        setFeedback({
          type: "error",
          text:
            result.error ??
            (isMyanmar
              ? "ဖိုင်ဖတ်၍မရပါ။ မှန်ကန်သော JSON ဖိုင်ကို ရွေးပါ။"
              : "Could not import this file."),
        });
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetProgress();
    setConfirmReset(false);
    setFeedback({
      type: "success",
      text: isMyanmar
        ? "မှတ်တမ်းအားလုံးကို ပြန်လည်ရှင်းလင်းပြီးပါပြီ။"
        : "All local progress has been reset.",
    });
  };

  return (
		<AnimatePresence>
			{open && (
				<div
					className="fixed inset-0 z-[100] flex items-center justify-center p-4"
					role="dialog"
					aria-modal="true"
					aria-labelledby="settings-modal-title"
				>
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={onClose}
						className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm"
					/>

					<motion.div
						initial={{ opacity: 0, scale: 0.96, y: 12 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.96, y: 10 }}
						transition={{ duration: 0.2, ease: "easeOut" }}
						className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl glass-card p-6 sm:p-7"
					>
						<div className="flex items-start justify-between gap-4">
							<div>
								<h2
									id="settings-modal-title"
									className={`text-xl font-bold tracking-tight text-foreground ${
										isMyanmar ? "text-mm" : ""
									}`}
								>
									{isMyanmar
										? "ဆက်တင်နှင့် မှတ်တမ်းသိမ်းဆည်းမှု"
										: "Settings & Backup"}
								</h2>
								<p
									className={`mt-1 text-sm text-foreground-muted ${
										isMyanmar ? "text-mm" : ""
									}`}
								>
									{isMyanmar
										? "သင်ယူမှုမှတ်တမ်းကို ဘရောက်ဆာထဲတွင် အလိုအလျောက် သိမ်းဆည်းထားပါသည်။"
										: "Your progress is saved locally in this browser. Export a backup anytime."}
								</p>
							</div>
							<button
								type="button"
								onClick={onClose}
								aria-label="Close settings"
								className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full glass-pill text-foreground-muted transition-colors hover:text-foreground"
							>
								<X className="h-4 w-4" />
							</button>
						</div>

						{/* Support / Donate CTA */}
						<div
							className="mt-4 flex items-center justify-between gap-4 rounded-2xl border p-4"
							style={{
								borderColor: "rgba(244, 63, 94, 0.28)",
								backgroundColor: "rgba(244, 63, 94, 0.06)",
							}}
						>
							<div className="flex items-center gap-3">
								<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
									<HandHeart className="h-4.5 w-4.5" strokeWidth={2.2} />
								</span>
								<div>
									<div
										className={`text-sm font-semibold text-foreground ${
											isMyanmar ? "text-mm" : ""
										}`}
									>
										{isMyanmar ? "ကူညီပံ့ပိုးရန်" : "Donate Us"}
									</div>
									<div
										className={`text-xs text-foreground-muted ${
											isMyanmar ? "text-mm" : ""
										}`}
									>
										{isMyanmar
											? "KBZPay, WavePay ဖြင့် ပံ့ပိုးနိုင်ပါသည်"
											: "Support via KBZPay or WavePay"}
									</div>
								</div>
							</div>
							<button
								type="button"
								onClick={openDonateModal}
								className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-rose-500/25 transition-transform hover:-translate-y-0.5"
							>
								<HandHeart className="h-4 w-4" strokeWidth={2.2} />
								<span className={isMyanmar ? "text-mm !leading-none" : ""}>
									{isMyanmar ? "ကူညီပံ့ပိုးရန်" : "Donate Us"}
								</span>
							</button>
						</div>

						{/* Learner Nickname Editor */}
						<form
							onSubmit={handleSaveNickname}
							className="mt-5 rounded-2xl border border-border p-4"
						>
							<div className="flex items-center justify-between gap-2">
								<label
									htmlFor="settings-nickname-input"
									className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground-muted ${
										isMyanmar ? "text-mm" : ""
									}`}
								>
									<UserRound className="h-3.5 w-3.5 text-skill-foundation" />
									{isMyanmar ? "သင့်အမည် (Nickname)" : "Your Nickname"}
								</label>
								<span className="text-[11px] font-semibold text-foreground-muted">
									{nicknameDraft.length}/20
								</span>
							</div>
							<div className="mt-2.5 flex items-center gap-2">
								<input
									id="settings-nickname-input"
									type="text"
									value={nicknameDraft}
									onChange={(e) =>
										setNicknameDraft(e.target.value.slice(0, 20))
									}
									maxLength={20}
									placeholder={
										isMyanmar ? "အမည်ထည့်ပါ..." : "Enter nickname..."
									}
									className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm font-semibold text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7] dark:placeholder:text-slate-400 text-mm"
								/>
								<button
									type="submit"
									disabled={
										!nicknameDraft.trim() || nicknameDraft.trim() === nickname
									}
									className="shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold text-white boss-gradient-bg shadow-sm transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
								>
									{isMyanmar ? "သိမ်းမည်" : "Save"}
								</button>
							</div>
						</form>

						{/* Stats snapshot */}
						<div className="mt-5 grid grid-cols-3 gap-2.5">
							<div className="rounded-2xl p-3 glass-pill text-center">
								<div className="text-[11px] font-medium text-foreground-muted">
									{isMyanmar ? "အဆင့်" : "Level"}
								</div>
								<div className="mt-1 text-lg font-extrabold text-foreground">
									{progress.currentLevel}
								</div>
							</div>
							<div className="rounded-2xl p-3 glass-pill text-center">
								<div className="flex items-center justify-center gap-1 text-[11px] font-medium text-foreground-muted">
									<Sparkles className="h-3 w-3 text-skill-foundation" />
									XP
								</div>
								<div className="mt-1 text-lg font-extrabold text-foreground">
									{progress.xp}
								</div>
							</div>
							<div className="rounded-2xl p-3 glass-pill text-center">
								<div className="flex items-center justify-center gap-1 text-[11px] font-medium text-foreground-muted">
									<Flame className="h-3 w-3 text-skill-speaking" />
									{isMyanmar ? "ရက်" : "Streak"}
								</div>
								<div className="mt-1 text-lg font-extrabold text-foreground">
									{progress.streakCount}
								</div>
							</div>
						</div>

						<div className="mt-3 flex items-center justify-between rounded-2xl px-4 py-2.5 glass-pill text-xs text-foreground-muted">
							<span className={isMyanmar ? "text-mm" : ""}>
								{isMyanmar ? "ပြီးစီးပြီးသင်ခန်းစာ" : "Completed lessons"}:{" "}
								<strong className="text-foreground">
									{progress.completedLessons.length}
								</strong>
							</span>
							<span className={isMyanmar ? "text-mm" : ""}>
								{isMyanmar ? "ပြန်လေ့ကျင့်ရန်" : "Due SRS"}:{" "}
								<strong className="text-foreground">
									{dueSrsItems.length}
								</strong>
							</span>
						</div>

						{/* Install App PWA Section */}
						<InstallAppButton variant="settings" />

						{/* Daily Streak Reminders Section */}
						<div className="mt-5 space-y-3 rounded-2xl border border-border p-4">
							<div className="flex items-center justify-between gap-4">
								<div className="flex items-center gap-3">
									<span
										className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
										style={{
											backgroundColor: "var(--skill-foundation-soft)",
											color: "var(--skill-foundation)",
										}}
									>
										<Bell className="h-4.5 w-4.5" />
									</span>
									<div>
										<div
											className={`text-sm font-semibold text-foreground ${
												isMyanmar ? "text-mm" : ""
											}`}
										>
											{isMyanmar
												? "နေ့စဉ် ဆက်တိုက်ရက် သတိပေးချက်"
												: "Daily Streak Reminders"}
										</div>
										<div className="text-xs text-foreground-muted">
											Permission:{" "}
											<span className="font-semibold capitalize">
												{notifPerm}
											</span>
										</div>
									</div>
								</div>
								<button
									type="button"
									role="switch"
									aria-checked={reminderPrefs.enabled}
									onClick={handleToggleReminders}
									className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
										reminderPrefs.enabled
											? "boss-gradient-bg"
											: "bg-slate-300 dark:bg-slate-700"
									}`}
								>
									<span
										className={`absolute left-0 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
											reminderPrefs.enabled ? "translate-x-6" : "translate-x-1"
										}`}
									/>
								</button>
							</div>

							{/* Preferred Reminder Time Picker */}
							<div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
								<span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted">
									<Clock className="h-3.5 w-3.5" />
									{isMyanmar ? "သတိပေးချိန်" : "Reminder Time"}
								</span>
								<div className="flex flex-wrap items-center gap-1.5">
									{TIME_PRESETS.map((preset) => {
										const active = reminderPrefs.reminderTime === preset.value;
										return (
											<button
												key={preset.value}
												type="button"
												onClick={() => handleTimeChange(preset.value)}
												className={`rounded-xl px-2.5 py-1 text-xs font-bold transition-colors ${
													active
														? "boss-gradient-bg text-white"
														: "glass-pill text-foreground-muted hover:text-foreground"
												}`}
											>
												{preset.label}
											</button>
										);
									})}
									<input
										type="time"
										aria-label="Custom reminder time"
										value={reminderPrefs.reminderTime}
										onChange={(e) => handleTimeChange(e.target.value)}
										className="rounded-xl border border-border bg-white px-2 py-1 text-xs font-semibold text-[#1A2E35] focus:outline-none dark:bg-[#0f2229] dark:text-[#F4F7F7]"
									/>
								</div>
							</div>

							{/* Send Test Notification */}
							<div className="flex items-center justify-between gap-2 pt-1">
								<button
									type="button"
									onClick={handleSendTest}
									className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold glass-pill text-foreground transition-colors hover:bg-surface-muted"
								>
									<Send className="h-3.5 w-3.5 text-skill-foundation" />
									<span>
										{isMyanmar
											? "စမ်းသပ်သတိပေးချက် ပို့မည်"
											: "Send Test Notification"}
									</span>
								</button>
							</div>

							{/* iOS Safari Non-Standalone Tip */}
							{iosTip && (
								<div className="flex items-start gap-2 rounded-xl bg-amber-500/12 p-3 text-xs text-amber-800 dark:text-amber-200">
									<Share className="mt-0.5 h-3.5 w-3.5 shrink-0" />
									<span>
										Tap Share → Add to Home Screen to enable streak
										notifications on iPhone.
									</span>
								</div>
							)}
						</div>

						{/* Myanmar Assist toggle */}
						<div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-border p-4">
							<div className="flex items-center gap-3">
								<span
									className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
									style={{
										backgroundColor: "var(--skill-reading-soft)",
										color: "var(--skill-reading)",
									}}
								>
									<Languages className="h-4.5 w-4.5" />
								</span>
								<div>
									<div
										className={`text-sm font-semibold text-foreground ${
											isMyanmar ? "text-mm" : ""
										}`}
									>
										{isMyanmar ? "မြန်မာဘာသာ အကူအညီ" : "Myanmar Assist"}
									</div>
									<div
										className={`text-xs text-foreground-muted ${
											isMyanmar ? "text-mm" : ""
										}`}
									>
										{isMyanmar
											? "ရှင်းလင်းချက်နှင့် အကြံပြုချက်များကို မြန်မာလို ပြသမည်"
											: "Show Burmese hints and explanations in lessons"}
									</div>
								</div>
							</div>
							<button
								type="button"
								role="switch"
								aria-checked={progress.mmAssistEnabled}
								onClick={toggleMmAssist}
								className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
									progress.mmAssistEnabled
										? "boss-gradient-bg"
										: "bg-slate-300 dark:bg-slate-700"
								}`}
							>
								<span
									className={`absolute left-0 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
										progress.mmAssistEnabled ? "translate-x-6" : "translate-x-1"
									}`}
								/>
							</button>
						</div>

						{/* Export / Import buttons */}
						<div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
							<button
								type="button"
								onClick={() => {
									downloadProgressJson();
									setFeedback({
										type: "success",
										text: isMyanmar
											? "JSON အရန်ဖိုင်ကို ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ။"
											: "Progress backup downloaded.",
									});
								}}
								className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white boss-gradient-bg shadow-sm transition-transform hover:-translate-y-0.5 ${
									isMyanmar ? "text-mm" : ""
								}`}
							>
								<Download className="h-4 w-4" />
								<span>
									{isMyanmar ? "Export (.json)" : "Export Progress (.json)"}
								</span>
							</button>

							<button
								type="button"
								onClick={handleImportClick}
								className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold glass-pill text-foreground transition-transform hover:-translate-y-0.5 ${
									isMyanmar ? "text-mm" : ""
								}`}
							>
								<Upload className="h-4 w-4" />
								<span>
									{isMyanmar ? "Import (.json)" : "Import Progress (.json)"}
								</span>
							</button>

							<input
								ref={fileInputRef}
								type="file"
								accept="application/json,.json"
								onChange={handleFileChange}
								className="hidden"
							/>
						</div>

						{/* Feedback message */}
						{feedback && (
							<div
								className={`mt-4 flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-medium ${
									feedback.type === "success"
										? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
										: "bg-rose-500/12 text-rose-700 dark:text-rose-300"
								}`}
							>
								{feedback.type === "success" ? (
									<CheckCircle2 className="h-4 w-4 shrink-0" />
								) : (
									<AlertCircle className="h-4 w-4 shrink-0" />
								)}
								<span className={isMyanmar ? "text-mm" : ""}>
									{feedback.text}
								</span>
							</div>
						)}

						{/* Suggest / Feedback CTA */}
						<div
							className="mt-4 flex items-center justify-between gap-4 rounded-2xl border p-4"
							style={{
								borderColor: "rgba(0, 180, 216, 0.28)",
								backgroundColor: "rgba(0, 180, 216, 0.06)",
							}}
						>
							<div className="flex items-center gap-3">
								<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00B4D8]/15 text-[#006D77] dark:text-[#00E5A3]">
									<Lightbulb className="h-4.5 w-4.5" strokeWidth={2.2} />
								</span>
								<div>
									<div
										className={`text-sm font-semibold text-foreground ${
											isMyanmar ? "text-mm" : ""
										}`}
									>
										{isMyanmar
											? "အကြံပြုချက် ပေးပို့ရန်"
											: "Suggest / Feedback"}
									</div>
									<div
										className={`text-xs text-foreground-muted ${
											isMyanmar ? "text-mm" : ""
										}`}
									>
										{isMyanmar
											? "အင်္ဂါရပ်အသစ်၊ သင်ခန်းစာတောင်းဆိုချက် သို့မဟုတ် အမှားသတင်းပို့ပါ"
											: "Share feature ideas, lesson requests, or bug reports"}
									</div>
								</div>
							</div>
							<button
								type="button"
								onClick={openSuggestionModal}
								className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#006D77] via-[#00B4D8] to-[#00E5A3] px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-[#00B4D8]/25 transition-transform hover:-translate-y-0.5"
							>
								<Lightbulb className="h-4 w-4" strokeWidth={2.2} />
								<span className={isMyanmar ? "text-mm !leading-none" : ""}>
									{isMyanmar ? "အကြံပြုရန်" : "Suggest"}
								</span>
							</button>
						</div>

						{/* Reset action */}
						<div className="mt-5 flex items-center justify-between border-t border-border pt-4">
							<span
								className={`text-xs text-foreground-muted ${
									isMyanmar ? "text-mm" : ""
								}`}
							>
								{confirmReset
									? isMyanmar
										? "သေချာပါသလား? ထပ်နှိပ်ပါ။"
										: "Are you sure? Click again to reset."
									: isMyanmar
										? "ဒေသတွင်းမှတ်တမ်း ရှင်းလင်းရန်"
										: "Danger zone"}
							</span>
							<button
								type="button"
								onClick={handleReset}
								className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
									confirmReset
										? "bg-rose-600 text-white"
										: "text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
								}`}
							>
								<RotateCcw className="h-3.5 w-3.5" />
								<span>
									{confirmReset
										? isMyanmar
											? "အတည်ပြုပါ"
											: "Confirm Reset"
										: isMyanmar
											? "ပြန်စမည်"
											: "Reset Progress"}
								</span>
							</button>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	);
}
