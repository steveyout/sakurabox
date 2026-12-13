"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Bookmark, Calendar, Compass, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/browse", label: "Browse", icon: Compass },
    { href: "/schedule", label: "Schedule", icon: Calendar },
    { href: "/watchlist", label: "My List", icon: Bookmark },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-3 inset-x-3 z-40 pb-[env(safe-area-inset-bottom)] flex justify-center pointer-events-none"
    >
      <div
        className="pointer-events-auto w-full max-w-sm rounded-full p-1.5 border border-[var(--glass-border)] backdrop-blur-2xl backdrop-saturate-150 shadow-[0_12px_40px_var(--glass-shadow)] grid grid-cols-4 items-center gap-1"
        style={{ backgroundColor: "var(--nav-pill-bg-scrolled)" }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-full text-[10px] font-semibold transition-colors",
                active ? "text-[var(--cta-text)]" : "text-slate-300 hover:text-[var(--text-primary)]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0.5 rounded-full bf-pill-active"
                />
              )}
              <Icon className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
