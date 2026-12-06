import React, { Suspense } from "react";
import { WatchlistClient } from "@/components/watchlist/WatchlistClient";

export const dynamic = "force-dynamic";

export default function WatchlistPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 pt-28 text-sm text-slate-400">
          Loading library...
        </div>
      }
    >
      <WatchlistClient />
    </Suspense>
  );
}
