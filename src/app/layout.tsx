import React, { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { Navbar } from "@/components/layout/Navbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Footer } from "@/components/layout/Footer";
import { SearchModal } from "@/components/search/SearchModal";
import { NavigationProgress } from "@/components/layout/NavigationProgress";
import { BackToTop } from "@/components/layout/BackToTop";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { DevToolsGuard } from "@/components/security/DevToolsGuard";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "https://sakurabox.live";

export const viewport: Viewport = {
  themeColor: "#0a0714",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "SakuraBox — Watch Anime Online",
    template: "%s | SakuraBox",
  },
  description:
    "Stream trending, seasonal, and classic anime online in HD with Sub & Dub, episode tracking, and weekly airing schedules.",
  applicationName: "SakuraBox",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SakuraBox",
  },
  openGraph: {
    type: "website",
    siteName: "SakuraBox",
    title: "SakuraBox — Watch Anime Online",
    description:
      "Stream trending, seasonal, and classic anime online in HD with Sub & Dub, episode tracking, and weekly airing schedules.",
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "SakuraBox — Watch Anime Online",
    description:
      "Stream trending, seasonal, and classic anime online in HD with Sub & Dub, episode tracking, and weekly airing schedules.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable} antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var m=document.querySelector(\'meta[name="color-scheme"]\');if(m){m.content=localStorage.getItem("color-scheme")||"light dark";}}catch(e){}',
          }}
        />
      </head>
      <body className="min-h-dvh flex flex-col selection:bg-white/25">
        {/* Subtle neutral obsidian ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-30"
        >
          <div className="ambient-orb-a absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full bg-slate-500/18 blur-[150px]" />
          <div className="ambient-orb-b absolute top-1/3 -right-40 h-[560px] w-[560px] rounded-full bg-indigo-500/12 blur-[160px]" />
          <div className="ambient-orb-a absolute -bottom-48 left-1/3 h-[460px] w-[460px] rounded-full bg-zinc-400/10 blur-[150px]" />
        </div>

        <AppProviders>
          <Suspense fallback={null}>
            <GoogleAnalytics />
            <NavigationProgress />
          </Suspense>
          <Navbar />
          <main className="flex-1 w-full min-w-0 overflow-x-clip pb-24 md:pb-12">{children}</main>
          <Footer />
          <MobileBottomNav />
          <BackToTop />
          <SearchModal />
          <DevToolsGuard />
        </AppProviders>
      </body>
    </html>
  );
}
