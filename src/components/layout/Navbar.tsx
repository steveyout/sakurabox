"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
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
  const { openSearch } = useSearch();
  const { authenticated, user, login, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed top-0 inset-x-0 z-40 px-2.5 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pointer-events-none">
      <nav
        aria-label="Primary Navigation"
        className={cn(
          "mx-auto max-w-7xl rounded-full px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-3 min-w-0 pointer-events-auto transition-all duration-300",
          scrolled
            ? "glass-nav shadow-2xl"
            : "bg-black/35 backdrop-blur-xl border border-white/[0.1]"
        )}
      >
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 sm:gap-2.5 group shrink-0 pl-0.5"
        >
          <SakuraLogo className="h-7 w-7 sm:h-9 sm:w-9 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-12 drop-shadow-[0_0_10px_rgba(255,107,157,0.45)]" />
          <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-white">
            Sakura<span className="text-[#ff6b9d]">Box</span>
          </span>
        </Link>

        {/* Desktop Pill Links (hidden on mobile; mobile uses MobileBottomNav) */}
        <div className="hidden md:flex items-center gap-1 rounded-full bg-white/[0.05] p-1 border border-white/[0.08]">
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
                  "relative flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-colors",
                  active
                    ? "text-white"
                    : "text-slate-300 hover:text-white"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#ff6b9d]/30 to-[#a78bfa]/30 border border-[#ff6b9d]/45 shadow-sm shadow-[#ff6b9d]/25"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 text-[#ff6b9d]" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Right Pill Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
          {/* Desktop Search Pill */}
          <button
            type="button"
            onClick={openSearch}
            className="hidden md:flex items-center gap-2.5 px-4 py-1.5 rounded-full glass-pill text-sm text-slate-300 hover:text-white hover:border-[#ff6b9d]/45 transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4 text-[#ff6b9d]" />
            <span>Search...</span>
            <kbd className="ml-0.5 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-mono text-slate-300">
              Ctrl K
            </kbd>
          </button>

          <ThemeToggle />

          {/* AniList Account Pill */}
          {authenticated && user ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/watchlist"
                className="flex items-center gap-2 rounded-full glass-pill pl-1.5 pr-3.5 py-1 hover:border-[#ff6b9d]/45 transition-colors"
              >
                {user.avatar?.medium ? (
                  <img
                    src={user.avatar.medium}
                    alt={user.name}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="h-6 w-6 rounded-full bg-[#ff6b9d]/30 flex items-center justify-center text-xs font-bold">
                    {user.name[0]}
                  </span>
                )}
                <span className="text-xs sm:text-sm font-medium text-white max-w-[90px] truncate">
                  {user.name}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                title="Sign out of AniList"
                aria-label="Sign out of AniList"
                className="p-2 rounded-full glass-pill text-slate-300 hover:text-rose-300 hover:border-rose-400/40 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={login}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full glass-pill text-xs sm:text-sm font-medium text-white hover:border-[#ff6b9d]/50 hover:bg-[#ff6b9d]/15 transition-colors cursor-pointer"
            >
              <LogIn className="h-4 w-4 text-[#ff6b9d]" />
              <span>AniList</span>
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
