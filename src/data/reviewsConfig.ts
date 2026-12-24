/** @format */

import type { UserReview } from "@/types/review";

/**
 * Paste your deployed Google Apps Script Web App URL in .env.local as:
 *   NEXT_PUBLIC_REVIEWS_API_URL=https://script.google.com/macros/s/.../exec
 * or directly inside FALLBACK_REVIEWS_API_URL below.
 */
const FALLBACK_REVIEWS_API_URL =
	"https://script.google.com/macros/s/AKfycbwJwqFl9iHiEWJjazy51-3i0DC15Pt59YZJirRxlSC3aYxA11D2BwqBdhQeWJOSTQn2Ig/exec";

export const REVIEWS_API_URL: string =
	process.env.NEXT_PUBLIC_REVIEWS_API_URL?.trim() || FALLBACK_REVIEWS_API_URL;

export const REVIEW_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours per browser

export const STARTER_REVIEWS: UserReview[] = [
	{
		id: "starter-1",
		name: "Su Myat Noe",
		level: "A2",
		rating: 5,
		comment:
			"မြန်မာလို ရှင်းပြချက်တွေက အရမ်းနားလည်ရလွယ်တယ်။ SOV ကနေ SVO ပြောင်းတဲ့ animation လေးကို အကြိုက်ဆုံးပါပဲ!",
		createdAt: "2026-12-10T09:30:00.000Z",
	},
	{
		id: "starter-2",
		name: "Kyaw Zin Htet",
		level: "B1",
		rating: 5,
		comment:
			"The 4-skill placement test let me skip straight to B1 without wasting time on basics. Daily Vocab takes 2 minutes on the bus!",
		createdAt: "2026-12-12T14:15:00.000Z",
	},
	{
		id: "starter-3",
		name: "Hnin Wai",
		level: "A1",
		rating: 5,
		comment:
			"အသံထွက်လေ့ကျင့်တဲ့ Speaking Shadowing နဲ့ SRS Review က နေ့တိုင်း ၅ မိနစ်လောက်ပဲ အချိန်ပေးရတာမို့ ဆက်တိုက်လေ့လာဖြစ်နေပါပြီ။",
		createdAt: "2026-12-14T06:45:00.000Z",
	},
	{
		id: "starter-4",
		name: "Aung Ko Min",
		level: "B2",
		rating: 4,
		comment:
			"Clean design, works offline as a PWA on my phone, and the workplace email reading passages feel very practical for real jobs.",
		createdAt: "2026-12-15T11:20:00.000Z",
	},
	{
		id: "starter-5",
		name: "May Thu",
		level: "C1",
		rating: 5,
		comment:
			"Finally an English app built with natural Myanmar Unicode instead of awkward machine translation. Love the dark mode and streak reminders!",
		createdAt: "2026-12-16T08:10:00.000Z",
	},
	{
		id: "starter-6",
		name: "Thura Aung",
		level: "A2",
		rating: 5,
		comment:
			"Boss Quiz 80% အောင်မှ နောက်အခန်းဖွင့်ပေးတာလေးက တကယ်စိတ်ဝင်စားဖို့ကောင်းတယ်။ နေ့စဉ် Streak မပြတ်အောင် ကြိုးစားနေပါတယ်!",
		createdAt: "2026-12-17T04:00:00.000Z",
	},
];
