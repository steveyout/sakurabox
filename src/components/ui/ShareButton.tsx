"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Share2, X } from "lucide-react";
import { attachDialogBehavior, closeTopLayerDialog } from "@/lib/dialog";

interface ShareButtonProps {
  title: string;
  text: string;
  path: string;
  compact?: boolean;
}

const SOCIAL_PLATFORMS = [
  {
    id: "x",
    label: "X / Twitter",
    badge: "𝕏",
    accent: "hover:border-white/40 hover:bg-white/10",
    buildUrl: (url: string, title: string, text: string) =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        text || title
      )}&url=${encodeURIComponent(url)}`,
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    badge: "WA",
    accent: "hover:border-emerald-400/50 hover:bg-emerald-500/15",
    buildUrl: (url: string, title: string, text: string) =>
      `https://wa.me/?text=${encodeURIComponent(`${text || title} ${url}`)}`,
  },
  {
    id: "telegram",
    label: "Telegram",
    badge: "TG",
    accent: "hover:border-sky-400/50 hover:bg-sky-500/15",
    buildUrl: (url: string, title: string, text: string) =>
      `https://t.me/share/url?url=${encodeURIComponent(
        url
      )}&text=${encodeURIComponent(text || title)}`,
  },
  {
    id: "reddit",
    label: "Reddit",
    badge: "RD",
    accent: "hover:border-orange-400/50 hover:bg-orange-500/15",
    buildUrl: (url: string, title: string) =>
      `https://www.reddit.com/submit?url=${encodeURIComponent(
        url
      )}&title=${encodeURIComponent(title)}`,
  },
  {
    id: "facebook",
    label: "Facebook",
    badge: "FB",
    accent: "hover:border-blue-400/50 hover:bg-blue-500/15",
    buildUrl: (url: string) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
] as const;

export function ShareButton({
  title,
  text,
  path,
  compact = false,
}: ShareButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headingId = useId();

  const [origin, setOrigin] = useState("https://sakurabox.live");
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    const cleanup = attachDialogBehavior(dialogRef.current);
    const t = setTimeout(() => {
      if (typeof window !== "undefined") {
        setOrigin(window.location.origin);
      }
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        setCanNativeShare(true);
      }
    }, 0);
    return () => {
      cleanup();
      clearTimeout(t);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const shareUrl = `${origin}${normalizedPath}`;

  const handleNativeShare = async () => {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return;
    }
    try {
      await navigator.share({ title, text, url: shareUrl });
    } catch {
      // User dismissed share sheet; keep modal open for manual links
    }
  };

  const handleCopy = async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCopyStatus("");
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyState("copied");
      requestAnimationFrame(() => setCopyStatus("Copied"));
    } catch {
      setCopyState("failed");
      requestAnimationFrame(() => setCopyStatus("Copy failed"));
    }
    timerRef.current = setTimeout(() => {
      setCopyState("idle");
      setCopyStatus("");
    }, 2000);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label={compact ? `Share ${title}` : undefined}
        className={
          compact
            ? "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl glass-pill text-xs font-medium text-slate-200 hover:text-white hover:border-[#ff6b9d]/50 transition-colors cursor-pointer"
            : "inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-2xl glass-pill text-sm font-semibold text-white hover:border-[#ff6b9d]/50 transition-colors cursor-pointer"
        }
      >
        <Share2 className="h-4 w-4 text-[#ff6b9d]" aria-hidden="true" />
        <span className={compact ? "hidden sm:inline" : undefined}>Share</span>
      </button>

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby={headingId}
        className="sakura-dialog w-full max-w-md"
      >
        <div className="glass-panel-strong rounded-3xl p-5 sm:p-6 space-y-4 border border-white/15">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 id={headingId} className="font-display text-lg font-bold text-white">
                Share
              </h1>
              <p className="text-xs text-slate-400 truncate">{title}</p>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => void closeTopLayerDialog(dialogRef.current)}
              aria-label="Close share dialog"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {canNativeShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl sakura-gradient-btn text-xs sm:text-sm font-semibold text-white cursor-pointer"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              Share via Device Sheet
            </button>
          )}

          {/* Social Targets */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SOCIAL_PLATFORMS.map((platform) => (
              <a
                key={platform.id}
                href={platform.buildUrl(shareUrl, title, text)}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs font-medium text-slate-100 transition-colors ${platform.accent}`}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 font-mono text-[10px] font-bold text-[#ff6b9d] shrink-0"
                >
                  {platform.badge}
                </span>
                <span className="truncate">{platform.label}</span>
              </a>
            ))}
          </div>

          {/* Copy Link for Discord or Anywhere */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Direct link (Discord, forums, or chat)</span>
              <span
                role="status"
                className={`font-medium transition-opacity duration-150 ${
                  copyStatus
                    ? copyState === "failed"
                      ? "opacity-100 text-rose-300"
                      : "opacity-100 text-emerald-300"
                    : "opacity-0"
                }`}
              >
                {copyStatus}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Share URL"
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-mono text-slate-200 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label="Copy share link"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl sakura-gradient-btn text-xs font-semibold text-white cursor-pointer shrink-0"
              >
                {copyState === "copied" ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copyState === "copied" ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
