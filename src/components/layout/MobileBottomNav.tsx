"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Bookmark, Calendar, Compass, Home, Search } from "lucide-react";
import { useSearch } from "@/context/SearchContext";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { isOpen, openSearch } = useSearch();

  const items = [
    { type: "link" as const, href: "/", label: "Home", icon: Home },
    { type: "link" as const, href: "/browse", label: "Browse", icon: Compass },
    { type: "search" as const, label: "Search", icon: Search },
    { type: "link" as const, href: "/schedule", label: "Schedule", icon: Calendar },
    { type: "link" as const, href: "/watchlist", label: "My List", icon: Bookmark },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-3 inset-x-3 z-40 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="glass-nav rounded-full px-2 py-1.5 grid grid-cols-5 items-center gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          if (item.type === "search") {
            return (
              <button
                key="mobile-search"
                type="button"
                onClick={openSearch}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-full text-[10px] font-medium transition-colors cursor-pointer",
                  isOpen ? "text-white" : "text-slate-300 active:scale-95"
                )}
              >
                {isOpen && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0.5 rounded-full bg-gradient-to-r from-[#ff6b9d]/30 to-[#a78bfa]/25 border border-[#ff6b9d]/45 shadow-sm shadow-[#ff6b9d]/20"
                  />
                )}
                <Icon className="relative z-10 h-4.5 w-4.5 text-[#ff6b9d]" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          }

          const active =
            !isOpen &&
            (item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-full text-[10px] font-medium transition-colors",
                active ? "text-white" : "text-slate-400 hover:text-slate-200"
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0.5 rounded-full bg-gradient-to-r from-[#ff6b9d]/30 to-[#a78bfa]/25 border border-[#ff6b9d]/45 shadow-sm shadow-[#ff6b9d]/20"
                />
              )}
              <Icon
                className={cn(
                  "relative z-10 h-4.5 w-4.5 transition-colors",
                  active ? "text-[#ff6b9d]" : "text-slate-400"
                )}
              />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
