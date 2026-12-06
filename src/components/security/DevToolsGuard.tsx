"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, RotateCw } from "lucide-react";

export function DevToolsGuard() {
  const enabled = process.env.NEXT_PUBLIC_DISABLE_DEVTOOLS !== "false";
  const [detected, setDetected] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    const blockContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
    };

    const blockKeys = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      const ctrlOrCmd = e.ctrlKey || e.metaKey;

      // F12
      if (e.key === "F12") {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // Ctrl+Shift+I / J / C / K (Chrome / Edge / Firefox DevTools)
      if (ctrlOrCmd && e.shiftKey && ["I", "J", "C", "K"].includes(key)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // Cmd+Option+I / J / C / U (macOS Chrome / Safari)
      if (e.metaKey && e.altKey && ["I", "J", "C", "U"].includes(key)) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // Ctrl+U / Ctrl+S (View Source / Save Page)
      if (ctrlOrCmd && !e.shiftKey && ["U", "S"].includes(key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const stopVideos = () => {
      document.querySelectorAll("video").forEach((video) => {
        try {
          video.pause();
          if (video.src) {
            video.removeAttribute("src");
            video.load();
          }
        } catch {
          // Ignore cleanup error
        }
      });
    };

    const checkDevTools = () => {
      // 1. Docked DevTools size delta heuristic (skip when fullscreen)
      const isFullscreen = Boolean(document.fullscreenElement);
      const widthDiff = Math.abs(window.outerWidth - window.innerWidth);
      const heightDiff = Math.abs(window.outerHeight - window.innerHeight);
      const sizeTrigger = !isFullscreen && (widthDiff > 180 || heightDiff > 180);

      // 2. Timing probe for undocked DevTools breakpoints
      let timingTrigger = false;
      try {
        const start = performance.now();
        (() => {}).constructor("debugger")();
        if (performance.now() - start > 100) {
          timingTrigger = true;
        }
      } catch {
        // Ignore CSP-restricted Function constructor gracefully
      }

      if (sizeTrigger || timingTrigger) {
        stopVideos();
        setDetected(true);
      } else {
        setDetected(false);
      }
    };

    document.addEventListener("contextmenu", blockContextMenu, true);
    window.addEventListener("keydown", blockKeys, true);
    window.addEventListener("resize", checkDevTools, { passive: true });
    const interval = setInterval(checkDevTools, 1200);
    const initialTimer = setTimeout(checkDevTools, 300);

    return () => {
      document.removeEventListener("contextmenu", blockContextMenu, true);
      window.removeEventListener("keydown", blockKeys, true);
      window.removeEventListener("resize", checkDevTools);
      clearInterval(interval);
      clearTimeout(initialTimer);
    };
  }, [enabled]);

  if (!enabled || !detected) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="devtools-guard-title"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#07070d]/95 backdrop-blur-2xl p-6"
    >
      <div className="glass-panel-strong rounded-3xl p-8 max-w-md w-full text-center space-y-5 border border-rose-400/35">
        <div className="mx-auto h-14 w-14 rounded-full bg-rose-500/20 border border-rose-400/40 flex items-center justify-center">
          <ShieldAlert className="h-7 w-7 text-rose-400" />
        </div>
        <div className="space-y-2">
          <h2 id="devtools-guard-title" className="font-display text-xl font-bold text-white">
            Developer Tools Detected
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Playback and inspection are paused while browser Developer Tools are open. Close DevTools to resume watching.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full sakura-gradient-btn text-sm font-semibold text-white cursor-pointer"
        >
          <RotateCw className="h-4 w-4" />
          Reload Page
        </button>
      </div>
    </div>
  );
}
