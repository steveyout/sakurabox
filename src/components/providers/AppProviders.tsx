"use client";

import React from "react";
import { MotionConfig } from "motion/react";
import { AuthProvider } from "@/context/AuthContext";
import { LibraryProvider } from "@/context/LibraryContext";
import { SearchProvider } from "@/context/SearchContext";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <LibraryProvider>
          <SearchProvider>{children}</SearchProvider>
        </LibraryProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
