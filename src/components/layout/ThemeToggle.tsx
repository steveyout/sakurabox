"use client";

import React, { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "color-scheme";

function getSystemScheme(): "light" | "dark" {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setMetaColorScheme(value: "light" | "dark" | "light dark") {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", value);
  }
}

export function ThemeToggle() {
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next = e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark";
      setMetaColorScheme(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const handleToggle = () => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const currentAttr = meta?.getAttribute("content");
    const system = getSystemScheme();
    const currentlyRendered: "light" | "dark" =
      currentAttr === "light" || currentAttr === "dark" ? currentAttr : system;

    const target: "light" | "dark" = currentlyRendered === "dark" ? "light" : "dark";

    // Two-state toggle rule: if target matches current OS preference, revert to system ("light dark")
    // and remove stored override; otherwise pin the literal scheme.
    if (target === system) {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore blocked storage cleanly
      }
      setMetaColorScheme("light dark");
    } else {
      try {
        window.localStorage.setItem(STORAGE_KEY, target);
      } catch {
        // Ignore blocked storage cleanly
      }
      setMetaColorScheme(target);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      title="Toggle light/dark theme"
      className="h-8 w-8 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-full glass-pill text-slate-200 hover:text-[var(--text-primary)] hover:border-[var(--glass-border-hover)] transition-colors cursor-pointer"
    >
      {/* When currently light, Sun is shown -> clicking switches to dark */}
      <span className="theme-icon-sun items-center justify-center">
        <Sun className="h-4 w-4 text-amber-500" />
        <span className="sr-only">Switch to dark theme</span>
      </span>
      {/* When currently dark, Moon is shown -> clicking switches to light */}
      <span className="theme-icon-moon items-center justify-center">
        <Moon className="h-4 w-4 text-[#a78bfa]" />
        <span className="sr-only">Switch to light theme</span>
      </span>
    </button>
  );
}
