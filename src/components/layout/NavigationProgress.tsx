"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { SakuraSpinner } from "@/components/ui/SakuraSpinner";

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const prevRouteRef = useRef(routeKey);
  const trickleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (trickleTimerRef.current) {
      clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
  };

  // Start progress bar on internal <a> navigation clicks
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      let destUrl: URL;
      try {
        destUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (destUrl.origin !== window.location.origin) return;

      const currentUrl = new URL(window.location.href);
      if (
        destUrl.pathname === currentUrl.pathname &&
        destUrl.search === currentUrl.search
      ) {
        return;
      }

      clearTimers();
      setVisible(true);
      setProgress(22);

      trickleTimerRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 86) return prev;
          return prev + Math.max(2, (86 - prev) * 0.18);
        });
      }, 180);

      // Safety fallback in case navigation is cancelled
      finishTimerRef.current = setTimeout(() => {
        clearTimers();
        setProgress(100);
        setTimeout(() => {
          setVisible(false);
          setProgress(0);
        }, 240);
      }, 8000);
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      clearTimers();
    };
  }, []);

  // Complete progress bar once routeKey updates
  useEffect(() => {
    if (prevRouteRef.current === routeKey) return;
    prevRouteRef.current = routeKey;

    const startFinish = setTimeout(() => {
      clearTimers();
      setProgress(100);
      finishTimerRef.current = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 240);
    }, 0);

    return () => clearTimeout(startFinish);
  }, [routeKey]);

  return (
    <>
      {/* Top Progress Bar */}
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            aria-hidden="true"
            className="pointer-events-none fixed top-0 inset-x-0 z-50 h-[3px] bg-white/[0.06]"
          >
            <div
              className="h-full bg-gradient-to-r from-[#ff6b9d] via-[#f472b6] to-[#a78bfa] shadow-[0_0_12px_rgba(255,107,157,0.8)] transition-[width] duration-200 ease-out"
              style={{ width: `${progress}%` }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Glass Pill Spinner */}
      <AnimatePresence>
        {visible && progress < 100 && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed top-20 right-4 sm:right-6 z-50 glass-panel rounded-full px-3.5 py-1.5 flex items-center gap-2 text-xs font-medium text-white shadow-xl"
          >
            <SakuraSpinner size="sm" />
            <span>Loading...</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
