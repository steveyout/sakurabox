"use client";

import React from "react";
import { motion } from "motion/react";
import { ChevronDown, RefreshCw, Server, Sparkles } from "lucide-react";
import type { AnimeProviderMeta } from "@/types/anime";

interface SourceSelectorProps {
  audio: "sub" | "dub";
  onChangeAudio: (audio: "sub" | "dub") => void;
  providers: AnimeProviderMeta[];
  selectedProvider: string;
  onSelectProvider: (providerId: string) => void;
  onRefreshStream: () => void;
  loading: boolean;
  activeProviderName?: string;
  cached?: boolean;
  duration?: string;
}

export function SourceSelector({
  audio,
  onChangeAudio,
  providers,
  selectedProvider,
  onSelectProvider,
  onRefreshStream,
  loading,
  activeProviderName,
  cached,
  duration,
}: SourceSelectorProps) {
  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Sub / Dub Segmented Pill Toggle */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Audio
          </span>
          <div className="relative inline-flex rounded-full bg-white/[0.06] p-1 border border-white/10">
            {(["sub", "dub"] as const).map((mode) => {
              const active = audio === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeAudio(mode)}
                  className={`relative px-4 py-1.5 rounded-full text-xs font-semibold uppercase transition-colors cursor-pointer ${
                    active ? "text-[var(--cta-text)]" : "text-slate-300 hover:text-[var(--text-primary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="audio-mode-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bf-pill-active"
                    />
                  )}
                  <span className="relative z-10">{mode}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status & Refresh */}
        <div className="flex items-center gap-2 text-xs text-slate-300">
          {activeProviderName && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-pill text-slate-100">
              <Sparkles className="h-3.5 w-3.5 text-[var(--sakura-ink)]" />
              {activeProviderName}
              {duration && <span className="text-slate-400">({duration})</span>}
              {cached && <span className="text-emerald-500">• Cached</span>}
            </span>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={onRefreshStream}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full glass-pill text-xs font-medium text-slate-200 hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Server Dropdown Row */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
          <Server className="h-3.5 w-3.5 text-slate-300" />
          Server
        </span>
        <div className="relative">
          <select
            aria-label="Select stream server"
            value={selectedProvider}
            disabled={loading}
            onChange={(e) => onSelectProvider(e.target.value)}
            className="appearance-none rounded-full bg-[var(--select-bg)] border border-white/10 pl-3.5 pr-9 py-1.5 text-xs font-semibold text-slate-100 focus:border-[var(--glass-border-hover)] focus:outline-none cursor-pointer disabled:opacity-60 min-w-[165px]"
          >
            <option value="">⚡ Auto (Fastest)</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label || `${p.emoji} ${p.displayName}`}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        </div>
      </div>
    </div>
  );
}
