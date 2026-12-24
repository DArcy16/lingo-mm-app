import type { CEFRLevel } from "@/types/lesson";

export type SuggestionCategory =
  | "feature"
  | "lesson_topic"
  | "bug"
  | "other";

export interface SuggestionPayload {
  type: "suggestion";
  name: string;
  level: CEFRLevel;
  category: SuggestionCategory;
  message: string;
  contact?: string;
  pageUrl?: string;
}
