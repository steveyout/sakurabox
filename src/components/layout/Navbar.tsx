"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  Compass,
  Home,
  LogIn,
  LogOut,
  Search,
} from "lucide-react";
import { SakuraLogo } from "@/components/ui/SakuraLogo";
import { useAuth } from "@/context/AuthContext";
import { useSearch } from "@/context/SearchContext";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/browse", label: "Browse", icon: Compass },
  { href: "/schedule", label: "Schedule", icon: Calendar },
  { href: "/watchlist", label: "My List", icon: Bookmark },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { openSearch } = useSearch();
  const { authenticated, user, login, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const showBack = pathname.startsWith("/anime/") || pathname.startsWith("/watch/");

  return (
    <header className="fixed top-0 inset-x-0 z-40 pointer-events-none">
      {/* Adaptive Top Atmospheric Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28"
        style={{
          background:
            "linear-gradient(to bottom, var(--nav-scrim-top) 0%, var(--nav-scrim-mid) 52%, transparent 100%)",
        }}
      />

      <nav
        aria-label="Primary Navigation"
        className="relative mx-auto max-w-7xl px-3 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 min-w-0"
      >
        {/* Left: Back arrow on detail/watch + Brand Logo */}
        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          {showBack && (
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go back"
              className="h-9 w-9 inline-flex items-center justify-center rounded-full glass-pill text-slate-100 hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <Link href="/" className="flex items-center gap-2 group pl-0.5">
            <SakuraLogo className="h-9 w-9 sm:h-10 sm:w-10 transition-transform duration-300 group-hover:scale-105" />
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
              SakuraBox
            </span>
          </Link>
        </div>

        {/* Right (Desktop): Unified Floating Frosted Pill */}
        <div
          className={cn(
            "hidden md:flex items-center gap-1 rounded-full p-1.5 border border-[var(--glass-border)] backdrop-blur-2xl backdrop-saturate-150 pointer-events-auto transition-all duration-300",
            scrolled
              ? "shadow-[0_10px_40px_var(--glass-shadow)]"
              : "shadow-[0_10px_40px_var(--glass-shadow)]"
          )}
          style={{
            backgroundColor: scrolled ? "var(--nav-pill-bg-scrolled)" : "var(--nav-pill-bg)",
          }}
        >
          <div className="flex items-center gap-0.5">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
                    active ? "text-[var(--cta-text)]" : "text-slate-300 hover:text-[var(--text-primary)]"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bf-pill-active"
                    />
                  )}
                  {active && <Icon className="relative z-10 h-3.5 w-3.5" />}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <span aria-hidden="true" className="mx-1.5 h-5 w-px bg-[var(--glass-border)]" />

          <button
            type="button"
            onClick={openSearch}
            title="Search Anime (Ctrl+K)"
            aria-label="Search anime"
            className="h-9 w-9 inline-flex items-center justify-center rounded-full text-slate-200 hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          <ThemeToggle />

          {authenticated && user ? (
            <div className="flex items-center gap-1 pl-0.5">
              <Link
                href="/watchlist"
                className="flex items-center gap-2 rounded-full glass-pill hover:bg-[var(--surface-hover)] pl-1.5 pr-3 py-1 transition-colors"
              >
                {user.avatar?.medium ? (
                  <img
                    src={user.avatar.medium}
                    alt={user.name}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="h-6 w-6 rounded-full bf-pill-active flex items-center justify-center text-xs font-bold">
                    {user.name[0]}
                  </span>
                )}
                <span className="text-xs font-medium text-white max-w-[84px] truncate">
                  {user.name}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                title="Sign out of AniList"
                aria-label="Sign out of AniList"
                className="h-9 w-9 inline-flex items-center justify-center rounded-full text-slate-300 hover:text-rose-400 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={login}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full glass-pill hover:bg-[var(--surface-hover)] text-xs font-semibold text-white transition-colors cursor-pointer ml-0.5"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>AniList</span>
            </button>
          )}
        </div>

        {/* Right (Mobile): Circular Search / Theme / AniList Buttons */}
        <div className="flex md:hidden items-center gap-1.5 pointer-events-auto shrink-0">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search anime"
            className="h-10 w-10 inline-flex items-center justify-center rounded-full glass-pill text-slate-100 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          <ThemeToggle />

          {authenticated && user ? (
            <Link
              href="/watchlist"
              aria-label={`Signed in as ${user.name}`}
              className="h-10 w-10 inline-flex items-center justify-center rounded-full glass-pill overflow-hidden"
            >
              {user.avatar?.medium ? (
                <img
                  src={user.avatar.medium}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs font-bold text-white">{user.name[0]}</span>
              )}
            </Link>
          ) : (
            <button
              type="button"
              onClick={login}
              aria-label="Connect AniList"
              className="h-10 px-3 inline-flex items-center justify-center gap-1 rounded-full glass-pill text-xs font-semibold text-white cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>AniList</span>
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
