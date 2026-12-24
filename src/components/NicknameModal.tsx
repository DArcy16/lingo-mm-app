/** @format */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Sparkles, UserRound } from "lucide-react";
import { useUserStore } from "@/store/useUserStore";
import { AppIconBadge } from "@/components/Brand";

const MAX_NICKNAME_LENGTH = 20;

export function NicknameModal() {
	const router = useRouter();
	const { isHydrated, nickname, setNickname } = useUserStore();
	const [draft, setDraft] = useState("");
	const inputRef = useRef<HTMLInputElement | null>(null);

	const shouldOpen = isHydrated && nickname.trim() === "";

	useEffect(() => {
		if (!shouldOpen) return;
		const timer = window.setTimeout(() => {
			inputRef.current?.focus();
		}, 120);
		return () => window.clearTimeout(timer);
	}, [shouldOpen]);

	const trimmed = draft.trim();
	const canSubmit = trimmed.length > 0;

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!canSubmit) return;
		setNickname(trimmed.slice(0, MAX_NICKNAME_LENGTH));
	};

	const handleStartWithLevelTest = () => {
		if (!canSubmit) return;
		setNickname(trimmed.slice(0, MAX_NICKNAME_LENGTH));
		router.push("/placement-test");
	};

	return (
		<AnimatePresence>
			{shouldOpen && (
				<div
					className="fixed inset-0 z-[120] flex items-center justify-center p-4"
					role="dialog"
					aria-modal="true"
					aria-labelledby="nickname-modal-title"
				>
					{/* Blurred backdrop */}
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.25 }}
						className="absolute inset-0 bg-slate-950/60 backdrop-blur-md"
					/>

					{/* Glassmorphic modal card */}
					<motion.div
						initial={{ opacity: 0, scale: 0.93, y: 18 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: 12 }}
						transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
						className="relative w-full max-w-md overflow-hidden rounded-3xl glass-card p-6 sm:p-8 shadow-2xl"
						style={{ borderColor: "var(--skill-foundation-border)" }}
					>
						{/* Ambient gradient glow */}
						<div
							aria-hidden="true"
							className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full opacity-25 blur-3xl"
							style={{ background: "var(--skill-boss-quiz-gradient)" }}
						/>
						<div
							aria-hidden="true"
							className="pointer-events-none absolute -bottom-16 -left-12 h-40 w-40 rounded-full opacity-20 blur-3xl"
							style={{ background: "var(--skill-foundation)" }}
						/>

						<div className="relative">
							{/* Badge icon */}
							<div className="mb-5 flex items-center gap-3">
								<AppIconBadge size="md" />
								<span className="font-extrabold tracking-tight text-base">
									<span className="text-[#1A2E35] dark:text-[#F9F8F5]">
										Lingo
									</span>{" "}
									<span className="text-[#00B4D8]">MM</span>
								</span>
							</div>

							{/* Bilingual Heading */}
							<h2
								id="nickname-modal-title"
								className="text-2xl font-extrabold tracking-tight text-foreground"
							>
								Welcome! What should we call you?
							</h2>
							<p className="mt-1.5 text-base font-semibold text-foreground-muted text-mm">
								ကြိုဆိုပါတယ်! သင့်ကို ဘယ်လိုခေါ်ရမလဲ?
							</p>

							{/* Form */}
							<form onSubmit={handleSubmit} className="mt-6 space-y-4">
								<div>
									<div className="relative flex items-center">
										<UserRound className="pointer-events-none absolute left-3.5 h-4.5 w-4.5 text-foreground-muted" />
										<input
											ref={inputRef}
											type="text"
											value={draft}
											onChange={(e) =>
												setDraft(e.target.value.slice(0, MAX_NICKNAME_LENGTH))
											}
											maxLength={MAX_NICKNAME_LENGTH}
											autoComplete="nickname"
											placeholder="e.g., Alex or မင်းမင်း"
											aria-label="Your nickname"
											className="w-full rounded-2xl border border-border bg-white py-3.5 pl-10 pr-14 text-base font-semibold text-[#1A2E35] placeholder:text-slate-400 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/25 dark:bg-[#0f2229] dark:text-[#F4F7F7] dark:placeholder:text-slate-400 text-mm"
										/>
										<span className="pointer-events-none absolute right-3.5 text-[11px] font-semibold text-foreground-muted">
											{draft.length}/{MAX_NICKNAME_LENGTH}
										</span>
									</div>
									<p className="mt-2 text-xs text-foreground-muted text-mm">
										English or Myanmar Unicode supported — you can change this
										anytime in Settings.
									</p>
								</div>

								<motion.button
									type="submit"
									disabled={!canSubmit}
									whileHover={canSubmit ? { scale: 1.015 } : undefined}
									whileTap={canSubmit ? { scale: 0.985 } : undefined}
									className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-base font-extrabold text-white transition-all ${
										canSubmit
											? "boss-gradient-bg shadow-lg shadow-rose-500/30 hover:shadow-xl hover:shadow-rose-500/40"
											: "cursor-not-allowed bg-slate-400/40 text-foreground-muted shadow-none dark:bg-slate-700/50"
									}`}
								>
									<span>Let&apos;s Go</span>
									<ArrowRight className="h-4.5 w-4.5" />
								</motion.button>

								<button
									type="button"
									disabled={!canSubmit}
									onClick={handleStartWithLevelTest}
									className="flex w-full items-center justify-center gap-2 rounded-2xl border border-brand-accent/35 glass-pill px-4 py-3 text-xs font-bold text-foreground transition-colors hover:border-brand-accent disabled:cursor-not-allowed disabled:opacity-45"
								>
									<Sparkles className="h-3.5 w-3.5 text-brand-primary dark:text-brand-highlight" />
									<span>
										Already know some English? Take Level Test (5 mins)
									</span>
								</button>
							</form>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	);
}
