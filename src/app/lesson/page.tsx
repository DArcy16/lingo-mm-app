import React, { Suspense } from "react";
import { LessonPlayer } from "@/components/player/LessonPlayer";

export default function LessonPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-14">
          <div className="h-[440px] w-full rounded-3xl glass-card animate-pulse" />
        </div>
      }
    >
      <LessonPlayer />
    </Suspense>
  );
}
