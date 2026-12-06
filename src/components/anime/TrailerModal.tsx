"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { attachDialogBehavior, closeTopLayerDialog } from "@/lib/dialog";

interface TrailerModalProps {
  trailerId: string | null;
  trailerSite: string | null;
  title: string;
  open: boolean;
  onClose: () => void;
}

export function TrailerModal({
  trailerId,
  trailerSite,
  title,
  open,
  onClose,
}: TrailerModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    return attachDialogBehavior(dialogRef.current, onClose);
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      void closeTopLayerDialog(dialog);
    }
  }, [open]);

  const embedUrl =
    trailerId && trailerSite?.toLowerCase() === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${trailerId}?autoplay=1&rel=0`
      : trailerId && trailerSite?.toLowerCase() === "dailymotion"
      ? `https://www.dailymotion.com/embed/video/${trailerId}?autoplay=1`
      : null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="trailer-modal-title"
      className="sakura-dialog w-full max-w-4xl"
    >
      <div className="glass-panel-strong rounded-3xl overflow-hidden border border-white/15">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <h1 id="trailer-modal-title" className="font-display font-semibold text-sm sm:text-base text-white truncate">
            {title} — Official Trailer
          </h1>
          <button
            type="button"
            autoFocus
            onClick={() => void closeTopLayerDialog(dialogRef.current)}
            aria-label="Close trailer"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="aspect-video w-full bg-black">
          {open && embedUrl ? (
            <iframe
              src={embedUrl}
              title={`${title} Trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-sm text-slate-400">
              Trailer unavailable.
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
