import React, { Suspense } from "react";
import { VocabPlayerView } from "@/components/VocabPlayerView";

export default function VocabPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-12">
          <div className="h-[420px] w-full rounded-3xl glass-card animate-pulse" />
        </div>
      }
    >
      <VocabPlayerView />
    </Suspense>
  );
}
