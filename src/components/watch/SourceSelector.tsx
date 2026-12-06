"use client";

import React from "react";
import { motion } from "motion/react";
import { RefreshCw, Server, Sparkles } from "lucide-react";
import type { AnimeProviderMeta, StreamSource } from "@/types/anime";

interface SourceSelectorProps {
  audio: "sub" | "dub";
  onChangeAudio: (audio: "sub" | "dub") => void;
  providers: AnimeProviderMeta[];
  selectedProvider: string;
  onSelectProvider: (providerId: string) => void;
  sources: StreamSource[];
  activeSourceIndex: number;
  onSelectSource: (idx: number) => void;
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
  sources,
  activeSourceIndex,
  onSelectSource,
  onRefreshStream,
  loading,
  activeProviderName,
  cached,
  duration,
}: SourceSelectorProps) {
  return (
    <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Sub / Dub Segmented Toggle */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Audio
          </span>
          <div className="relative inline-flex rounded-xl bg-white/[0.05] p-1 border border-white/10">
            {(["sub", "dub"] as const).map((mode) => {
              const active = audio === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeAudio(mode)}
                  className={`relative px-4 py-1.5 rounded-lg text-xs font-semibold uppercase transition-colors cursor-pointer ${
                    active ? "text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="audio-mode-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#ff6b9d] to-[#a78bfa] shadow-md shadow-[#ff6b9d]/30"
                    />
                  )}
                  <span className="relative z-10">{mode}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status & Refresh */}
        <div className="flex items-center gap-2.5 text-xs text-slate-400">
          {activeProviderName && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl glass-pill text-slate-200">
              <Sparkles className="h-3.5 w-3.5 text-[#ff6b9d]" />
              {activeProviderName}
              {duration && <span className="text-slate-400">({duration})</span>}
              {cached && <span className="text-emerald-400">• Cached</span>}
            </span>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={onRefreshStream}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-pill text-xs font-medium text-slate-200 hover:text-white hover:border-[#ff6b9d]/50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Providers Row */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 mr-1">
          <Server className="h-3.5 w-3.5 text-[#a78bfa]" />
          Servers:
        </span>
        <button
          type="button"
          onClick={() => onSelectProvider("")}
          className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
            selectedProvider === ""
              ? "bg-[#ff6b9d]/25 border border-[#ff6b9d]/50 text-white"
              : "glass-pill text-slate-300 hover:text-white"
          }`}
        >
          ⚡ Auto (Fastest)
        </button>
        {providers.map((p) => {
          const active = selectedProvider === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectProvider(p.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[#ff6b9d]/25 border border-[#ff6b9d]/50 text-white"
                  : "glass-pill text-slate-300 hover:text-white"
              }`}
            >
              {p.label || `${p.emoji} ${p.displayName}`}
            </button>
          );
        })}
      </div>

      {/* Multiple Stream Mirrors returned by current provider */}
      {sources.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.08]">
          <span className="text-xs font-medium text-slate-400 mr-1">Streams:</span>
          {sources.map((src, idx) => (
            <button
              key={src.id || idx}
              type="button"
              onClick={() => onSelectSource(idx)}
              className={`px-2.5 py-1 rounded-xl text-xs transition-colors cursor-pointer ${
                idx === activeSourceIndex
                  ? "bg-[#a78bfa]/25 border border-[#a78bfa]/50 text-white font-medium"
                  : "bg-white/[0.04] border border-white/[0.08] text-slate-300 hover:text-white"
              }`}
            >
              {src.optionLabel || `${src.server || "Mirror"} • ${src.quality}`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
