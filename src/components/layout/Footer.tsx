import React from "react";
import Link from "next/link";
import { SakuraLogo } from "@/components/ui/SakuraLogo";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/[0.06] bg-black/25 backdrop-blur-xl pb-24 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-400">
        <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-2 sm:gap-2.5">
          <div className="flex items-center gap-2 shrink-0">
            <SakuraLogo className="h-7 w-7" />
            <span className="font-display font-semibold text-white">
              Sakura<span className="text-[#ff6b9d]">Box</span>
            </span>
          </div>
          <span className="hidden sm:inline text-slate-500">•</span>
          <span className="text-xs text-slate-400">
            SakuraBox does not store any files on its server. All content is provided by non-affiliated third parties.
          </span>
        </div>

        <div className="flex items-center gap-5 text-xs">
          <Link href="/browse" className="hover:text-[#ff6b9d] transition-colors">
            Browse
          </Link>
          <Link href="/schedule" className="hover:text-[#ff6b9d] transition-colors">
            Schedule
          </Link>
          <Link href="/watchlist" className="hover:text-[#ff6b9d] transition-colors">
            My List
          </Link>
        </div>
      </div>
    </footer>
  );
}
