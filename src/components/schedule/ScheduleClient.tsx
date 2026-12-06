"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Calendar, Clock, Play, Star } from "lucide-react";
import { formatCountdown, getBestCover, getDisplayTitle } from "@/lib/utils";
import type { AiringScheduleItem } from "@/types/anime";

interface ScheduleClientProps {
  items: AiringScheduleItem[];
}

export function ScheduleClient({ items }: ScheduleClientProps) {
  const days = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Array.from({ length: 7 }, (_, offset) => {
      const d = new Date(startOfToday);
      d.setDate(startOfToday.getDate() + offset);
      return {
        key: d.toDateString(),
        label:
          offset === 0
            ? "Today"
            : offset === 1
            ? "Tomorrow"
            : d.toLocaleDateString(undefined, { weekday: "short" }),
        dateLabel: d.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        startSec: Math.floor(d.getTime() / 1000),
        endSec: Math.floor(d.getTime() / 1000) + 86400,
      };
    });
  }, []);

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const activeDay = days[selectedDayIdx];

  const dayItems = useMemo(() => {
    if (!activeDay) return [];
    return items.filter(
      (item) =>
        item.airingAt >= activeDay.startSec && item.airingAt < activeDay.endSec
    );
  }, [items, activeDay]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-24 sm:pt-28 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
          <Calendar className="h-7 w-7 text-[#ff6b9d]" />
          Airing Schedule
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Upcoming simulcast episodes over the next 7 days in your local time
        </p>
      </div>

      {/* 7-Day Glass Tabs */}
      <div className="carousel-track">
        {days.map((day, idx) => {
          const active = idx === selectedDayIdx;
          return (
            <button
              key={day.key}
              type="button"
              onClick={() => setSelectedDayIdx(idx)}
              className={`relative shrink-0 px-5 py-3 rounded-2xl border text-left transition-colors cursor-pointer min-w-[116px] ${
                active
                  ? "border-[#ff6b9d]/50 text-white"
                  : "glass-card text-slate-300 hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="schedule-day-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#ff6b9d]/25 to-[#a78bfa]/20 border border-[#ff6b9d]/40"
                />
              )}
              <div className="relative z-10">
                <p className="font-display text-sm font-bold">{day.label}</p>
                <p className="text-xs text-slate-400">{day.dateLabel}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Schedule Grid */}
      {dayItems.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center text-sm text-slate-400">
          No scheduled simulcast episodes found for {activeDay?.label}.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {dayItems.map((slot) => {
            const anime = slot.media;
            const title = getDisplayTitle(anime.title);
            const airDate = new Date(slot.airingAt * 1000);
            const timeStr = airDate.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
            });
            const aired = slot.timeUntilAiring <= 0;

            return (
              <div
                key={slot.id}
                className="glass-card rounded-2xl p-3.5 flex items-center gap-3.5 group"
              >
                <Link
                  href={`/anime/${anime.id}`}
                  prefetch={false}
                  className="h-24 w-17 rounded-xl overflow-hidden shrink-0 bg-slate-900"
                >
                  <img
                    src={getBestCover(anime)}
                    alt={title}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </Link>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#ff6b9d]">
                      <Clock className="h-3.5 w-3.5" />
                      {timeStr}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-medium ${
                        aired
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/25"
                          : "bg-white/[0.06] text-slate-300 border border-white/10"
                      }`}
                    >
                      {aired ? "Aired" : `in ${formatCountdown(slot.timeUntilAiring)}`}
                    </span>
                  </div>

                  <Link href={`/anime/${anime.id}`} prefetch={false} className="block">
                    <h2 className="font-display text-sm font-bold text-white line-clamp-2 group-hover:text-[#ff6b9d] transition-colors">
                      {title}
                    </h2>
                  </Link>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-xs text-slate-400">
                      Episode {slot.episode}
                      {anime.averageScore && (
                        <span className="ml-2 inline-flex items-center gap-0.5 text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300" />
                          {(anime.averageScore / 10).toFixed(1)}
                        </span>
                      )}
                    </span>

                    <Link
                      href={`/watch/${anime.id}/${slot.episode}`}
                      prefetch={false}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl sakura-gradient-btn text-[11px] font-semibold text-white"
                    >
                      <Play className="h-3 w-3 fill-white" />
                      Watch
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
