import React from "react";
import { SakuraLogo } from "@/components/ui/SakuraLogo";
import { SakuraSpinner } from "@/components/ui/SakuraSpinner";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-32 pb-20 flex flex-col items-center justify-center min-h-[65vh]">
      <div className="glass-panel-strong rounded-3xl p-8 w-full max-w-sm text-center space-y-5">
        <div className="flex justify-center">
          <div className="relative h-16 w-16 rounded-full glass-pill flex items-center justify-center shadow-lg shadow-[#ff6b9d]/20">
            <SakuraLogo className="h-10 w-10" />
            <SakuraSpinner size="lg" className="absolute inset-0 h-16 w-16" />
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="font-display text-base font-bold text-white">
            Loading Sakura<span className="text-[#ff6b9d]">Box</span>
          </p>
          <p className="text-xs text-slate-400">
            Getting your anime ready...
          </p>
        </div>

        {/* Indeterminate Sakura Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div className="sakura-indeterminate-bar h-full w-1/2 rounded-full bg-gradient-to-r from-[#ff6b9d] via-[#f472b6] to-[#a78bfa]" />
        </div>
      </div>
    </div>
  );
}
