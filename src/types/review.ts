import type { CEFRLevel } from "@/types/lesson";

export interface UserReview {
  id: string;
  name: string;
  level: CEFRLevel;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string; // ISO timestamp
}

export interface SubmitReviewPayload {
  name: string;
  level: CEFRLevel;
  rating: number;
  comment: string;
}

export interface ReviewsSummary {
  reviews: UserReview[];
  averageRating: number;
  totalCount: number;
  source: "remote" | "cache" | "starter";
}
