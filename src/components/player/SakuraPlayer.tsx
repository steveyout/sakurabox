"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import {
  Captions,
  Cast,
  Check,
  ChevronRight,
  HelpCircle,
  Loader2,
  Maximize,
  Minimize,
  Monitor,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { attachDialogBehavior, closeTopLayerDialog } from "@/lib/dialog";
import { formatTimeSeconds } from "@/lib/utils";
import type { SkipSegment, StreamSource, StreamSubtitle } from "@/types/anime";

interface VttCue {
  start: number;
  end: number;
  text: string;
}

interface RemoteVideoElement extends HTMLVideoElement {
  webkitShowPlaybackTargetPicker?: () => void;
  webkitCurrentPlaybackTargetIsWireless?: boolean;
}

function parseTimestamp(ts: string): number {
  const parts = ts.trim().replace(",", ".").split(":");
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return 0;
}

function cleanCueText(raw: string): string {
  return raw
    .replace(/\{\\[^}]+\}/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function parseVttCues(vtt: string): VttCue[] {
  const lines = vtt.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const cues: VttCue[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (line.includes("-->")) {
      const [rawStart, rawEnd] = line.split("-->");
      const start = parseTimestamp(rawStart.trim().split(/\s+/)[0]);
      const end = parseTimestamp(rawEnd.trim().split(/\s+/)[0]);
      i += 1;
      const textLines: string[] = [];
      while (i < lines.length && lines[i].trim() !== "") {
        textLines.push(cleanCueText(lines[i]));
        i += 1;
      }
      const text = textLines.join("\n").trim();
      if (text && Number.isFinite(start) && Number.isFinite(end) && end > start) {
        cues.push({ start, end, text });
      }
    }
    i += 1;
  }
  return cues;
}

interface SakuraPlayerProps {
  sources: StreamSource[];
  activeSourceIndex: number;
  onSelectSource: (idx: number) => void;
  providerLabel?: string;
  subtitles: StreamSubtitle[];
  skipSegments?: SkipSegment[];
  autoSkipIntro?: boolean;
  autoSkipOutro?: boolean;
  poster?: string;
  accentColor?: string | null;
  title: string;
  episode: number;
  hasNextEpisode: boolean;
  onNextEpisode: () => void;
  onPrevEpisode: () => void;
  hasPrevEpisode: boolean;
  initialTime?: number;
  ambientMode: boolean;
  onToggleAmbient: () => void;
  theaterMode: boolean;
  onToggleTheater: () => void;
  autoPlay: boolean;
  autoNext: boolean;
  subtitleSize: "sm" | "md" | "lg";
  onChangeSubtitleSize: (size: "sm" | "md" | "lg") => void;
  subtitleColor: "white" | "yellow" | "cyan" | "pink";
  onChangeSubtitleColor: (color: "white" | "yellow" | "cyan" | "pink") => void;
  subtitleBgOpacity: "none" | "low" | "medium" | "high";
  onChangeSubtitleBgOpacity: (opacity: "none" | "low" | "medium" | "high") => void;
  subtitlePosition: "bottom" | "raised";
  onChangeSubtitlePosition: (pos: "bottom" | "raised") => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onStreamFailure?: () => void;
  loadingStream: boolean;
  streamError?: string | null;
}

export function SakuraPlayer({
  sources,
  activeSourceIndex,
  onSelectSource,
  providerLabel,
  subtitles,
  skipSegments = [],
  autoSkipIntro = false,
  autoSkipOutro = false,
  poster,
  accentColor,
  title,
  episode,
  hasNextEpisode,
  onNextEpisode,
  onPrevEpisode,
  hasPrevEpisode,
  initialTime = 0,
  ambientMode,
  onToggleAmbient,
  theaterMode,
  onToggleTheater,
  autoPlay,
  autoNext,
  subtitleSize,
  onChangeSubtitleSize,
  subtitleColor,
  onChangeSubtitleColor,
  subtitleBgOpacity,
  onChangeSubtitleBgOpacity,
  subtitlePosition,
  onChangeSubtitlePosition,
  onProgress,
  onStreamFailure,
  loadingStream,
  streamError,
}: SakuraPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shortcutsDialogRef = useRef<HTMLDialogElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<number>(0);
  const initialSeekAppliedRef = useRef<boolean>(false);
  const autoSkippedKeysRef = useRef<Set<string>>(new Set());

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [openMenu, setOpenMenu] = useState<"quality" | "captions" | "speed" | null>(null);
  const [hoverTime, setHoverTime] = useState<{ time: number; pct: number } | null>(null);

  // HLS levels
  const [hlsLevels, setHlsLevels] = useState<Array<{ index: number; label: string }>>([]);
  const [activeHlsLevel, setActiveHlsLevel] = useState<number>(-1);

  // Subtitles state (userSubOverride === undefined means auto-pick English/first)
  const [userSubOverride, setUserSubOverride] = useState<number | undefined>(
    undefined
  );
  const selectedSubIdx = useMemo(() => {
    if (userSubOverride !== undefined) {
      return userSubOverride < subtitles.length ? userSubOverride : -1;
    }
    if (!subtitles.length) return -1;
    const engIdx = subtitles.findIndex(
      (s) => s.language === "en" || s.label.toLowerCase().includes("english")
    );
    return engIdx >= 0 ? engIdx : 0;
  }, [userSubOverride, subtitles]);
  const [cues, setCues] = useState<VttCue[]>([]);

  // Ambient glow color
  const [ambientRgb, setAmbientRgb] = useState<string>(accentColor || "#ff6b9d");

  // Auto-next countdown
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);
  const [dismissedSkipKeys, setDismissedSkipKeys] = useState<string[]>([]);

  // Cast / AirPlay state
  const [canCast, setCanCast] = useState(false);
  const [isRemoteCasting, setIsRemoteCasting] = useState(false);
  const [castHint, setCastHint] = useState<string | null>(null);
  const castHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeSource = sources[activeSourceIndex] || sources[0] || null;

  // Reset initial seek marker when episode/source changes
  useEffect(() => {
    initialSeekAppliedRef.current = false;
    autoSkippedKeysRef.current.clear();
    const t = setTimeout(() => {
      setUserSubOverride(undefined);
      setNextCountdown(null);
      setDismissedSkipKeys([]);
    }, 0);
    return () => clearTimeout(t);
  }, [episode, activeSource?.url]);

  // Fetch & parse selected subtitle via /api/subtitle
  useEffect(() => {
    if (selectedSubIdx < 0 || !subtitles[selectedSubIdx]) {
      return;
    }
    let cancelled = false;
    const subUrl = subtitles[selectedSubIdx].url;
    fetch(`/api/subtitle?url=${encodeURIComponent(subUrl)}`)
      .then((r) => (r.ok ? r.text() : ""))
      .then((text) => {
        if (!cancelled) {
          setCues(text ? parseVttCues(text) : []);
        }
      })
      .catch(() => {
        if (!cancelled) setCues([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSubIdx, subtitles]);

  const activeCaptionText = useMemo(() => {
    if (selectedSubIdx < 0 || cues.length === 0) return "";
    const matching = cues.filter(
      (c) => currentTime >= c.start && currentTime <= c.end
    );
    return matching.map((m) => m.text).join("\n");
  }, [cues, currentTime, selectedSubIdx]);

  // Attach HLS or MP4 source
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSource?.url) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    void Promise.resolve().then(() => {
      setHlsLevels([]);
      setActiveHlsLevel(-1);
      setBuffering(true);
    });

    const url = activeSource.url;
    const isHls = activeSource.isM3U8 || url.includes(".m3u8");
    let mediaRecoveryAttempts = 0;
    let networkRecoveryAttempts = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let isDisposed = false;

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 60,
        maxMaxBufferLength: 120,
        maxBufferSize: 90 * 1000 * 1000,
        maxBufferHole: 0.8,
        backBufferLength: 30,
        highBufferWatchdogPeriod: 3,
        nudgeMaxRetry: 5,
        fragLoadingMaxRetry: 4,
        fragLoadingRetryDelay: 700,
        fragLoadingTimeOut: 20000,
        manifestLoadingMaxRetry: 3,
        levelLoadingMaxRetry: 3,
      });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        setBuffering(false);
        const levels = data.levels.map((lvl, idx) => ({
          index: idx,
          label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
        }));
        setHlsLevels(levels);
        if (autoPlay) {
          void video.play().catch(() => {});
        }
      });

      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data.fatal || isDisposed) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRecoveryAttempts < 3) {
          networkRecoveryAttempts += 1;
          setBuffering(true);
          retryTimer = setTimeout(() => {
            if (!isDisposed && hlsRef.current === hls) {
              hls.startLoad();
            }
          }, 500 * networkRecoveryAttempts);
          return;
        }
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRecoveryAttempts < 2) {
          mediaRecoveryAttempts += 1;
          hls.recoverMediaError();
          return;
        }
        hls.destroy();
        onStreamFailure?.();
      });
    } else if (isHls && video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = url;
      if (autoPlay) void video.play().catch(() => {});
    } else {
      video.src = url;
      if (autoPlay) void video.play().catch(() => {});
    }

    return () => {
      isDisposed = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeSource?.url, activeSource?.isM3U8, autoPlay, onStreamFailure]);

  // Ambient canvas sampling
  useEffect(() => {
    if (!ambientMode || !playing) return;
    if (!canvasRef.current) {
      const c = document.createElement("canvas");
      c.width = 24;
      c.height = 14;
      canvasRef.current = c;
    }

    const timer = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      try {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const count = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        r = Math.min(255, Math.round((r / count) * 1.15));
        g = Math.min(255, Math.round((g / count) * 1.15));
        b = Math.min(255, Math.round((b / count) * 1.15));
        if (r + g + b > 40) {
          setAmbientRgb(`rgb(${r}, ${g}, ${b})`);
        }
      } catch {
        // Cross-origin video tainted canvas; keep accentColor fallback silently
      }
    }, 350);

    return () => clearInterval(timer);
  }, [ambientMode, playing]);

  // Auto-hide controls
  const bumpControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (playing && !openMenu) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 2800);
    }
  }, [playing, openMenu]);

  useEffect(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (playing && !openMenu) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 2800);
    }
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [playing, openMenu]);

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Shortcuts dialog setup
  useEffect(() => {
    return attachDialogBehavior(shortcutsDialogRef.current);
  }, []);

  // Cast / AirPlay availability & session sync
  useEffect(() => {
    const video = videoRef.current as RemoteVideoElement | null;
    if (!video) return;

    let cancelled = false;
    let watchId: number | undefined;
    const cleanups: Array<() => void> = [];

    if (typeof video.webkitShowPlaybackTargetPicker === "function") {
      void Promise.resolve().then(() => {
        if (!cancelled) setCanCast(true);
      });
      const onAvailability = (e: Event) => {
        const ev = e as Event & { availability?: string };
        if (ev.availability) {
          setCanCast(ev.availability === "available");
        }
      };
      const onWireless = () => {
        setIsRemoteCasting(Boolean(video.webkitCurrentPlaybackTargetIsWireless));
      };
      video.addEventListener("webkitplaybacktargetavailabilitychanged", onAvailability);
      video.addEventListener("webkitcurrentplaybacktargetiswirelesschanged", onWireless);
      cleanups.push(() => {
        video.removeEventListener("webkitplaybacktargetavailabilitychanged", onAvailability);
        video.removeEventListener("webkitcurrentplaybacktargetiswirelesschanged", onWireless);
      });
    } else if (video.remote && typeof video.remote.prompt === "function") {
      const remote = video.remote;
      void Promise.resolve().then(() => {
        if (!cancelled) setCanCast(true);
      });
      if (typeof remote.watchAvailability === "function") {
        remote
          .watchAvailability((available) => {
            if (!cancelled && available) setCanCast(true);
          })
          .then((id) => {
            watchId = id;
          })
          .catch(() => {
            // Browser does not support background availability probing; keep button enabled
          });
      }
      const syncRemoteState = () => {
        setIsRemoteCasting(
          remote.state === "connected" || remote.state === "connecting"
        );
      };
      remote.addEventListener?.("connecting", syncRemoteState);
      remote.addEventListener?.("connect", syncRemoteState);
      remote.addEventListener?.("disconnect", syncRemoteState);
      cleanups.push(() => {
        remote.removeEventListener?.("connecting", syncRemoteState);
        remote.removeEventListener?.("connect", syncRemoteState);
        remote.removeEventListener?.("disconnect", syncRemoteState);
        if (watchId !== undefined) {
          void remote.cancelWatchAvailability?.(watchId).catch(() => {});
        }
      });
    }

    return () => {
      cancelled = true;
      for (const fn of cleanups) fn();
      if (castHintTimerRef.current) clearTimeout(castHintTimerRef.current);
    };
  }, []);

  const showCastHint = useCallback((msg: string) => {
    setCastHint(msg);
    if (castHintTimerRef.current) clearTimeout(castHintTimerRef.current);
    castHintTimerRef.current = setTimeout(() => {
      setCastHint(null);
    }, 4500);
  }, []);

  const handleCast = useCallback(async () => {
    const video = videoRef.current as RemoteVideoElement | null;
    if (!video) return;

    if (typeof video.webkitShowPlaybackTargetPicker === "function") {
      try {
        video.webkitShowPlaybackTargetPicker();
        return;
      } catch {
        showCastHint("Unable to open AirPlay picker in this browser.");
        return;
      }
    }

    if (video.remote && typeof video.remote.prompt === "function") {
      try {
        await video.remote.prompt();
        return;
      } catch (err) {
        const name = err instanceof Error ? err.name : "";
        if (name === "NotFoundError") {
          showCastHint(
            "No Cast or AirPlay TV found on your network. Check Wi-Fi or use Chrome Cast."
          );
        } else if (name !== "AbortError") {
          showCastHint(
            "Remote casting is unavailable here. Use your browser's Cast menu or Safari AirPlay."
          );
        }
        return;
      }
    }

    showCastHint("Use Chrome's Cast menu or Safari AirPlay to cast to your TV.");
  }, [showCastHint]);

  // Auto-next countdown
  useEffect(() => {
    if (nextCountdown === null) return;
    const timer = setTimeout(() => {
      if (nextCountdown <= 1) {
        setNextCountdown(null);
        onNextEpisode();
      } else {
        setNextCountdown((prev) => (prev !== null ? prev - 1 : null));
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [nextCountdown, onNextEpisode]);

  const validSkipSegments = useMemo(() => {
    if (!skipSegments.length) return [];
    if (duration <= 0) return skipSegments;
    return skipSegments.filter((s) => {
      if (s.start < 0 || s.start >= duration || s.end > duration + 5) return false;
      if (
        s.expectedDuration &&
        s.expectedDuration > 0 &&
        Math.abs(s.expectedDuration - duration) > 3
      ) {
        return false;
      }
      return true;
    });
  }, [skipSegments, duration]);

  const activeSkipSegment = useMemo(() => {
    if (!validSkipSegments.length) return null;
    return (
      validSkipSegments.find((s) => {
        const key = `${s.type}-${s.start}`;
        if (dismissedSkipKeys.includes(key)) return false;
        return currentTime >= s.start && currentTime < s.end - 0.5;
      }) || null
    );
  }, [validSkipSegments, currentTime, dismissedSkipKeys]);

  const handleSkipActiveSegment = useCallback(() => {
    const video = videoRef.current;
    if (!video || !activeSkipSegment) return;
    autoSkippedKeysRef.current.add(
      `${activeSkipSegment.type}-${activeSkipSegment.start}`
    );
    video.currentTime = Math.min(video.duration || activeSkipSegment.end, activeSkipSegment.end);
    setCurrentTime(video.currentTime);
  }, [activeSkipSegment]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const seekBy = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + delta));
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture().catch(() => {});
    } else {
      await video.requestPictureInPicture().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          bumpControls();
          break;
        case "arrowleft":
          e.preventDefault();
          seekBy(-5);
          bumpControls();
          break;
        case "arrowright":
          e.preventDefault();
          seekBy(5);
          bumpControls();
          break;
        case "j":
          e.preventDefault();
          seekBy(-10);
          bumpControls();
          break;
        case "l":
          e.preventDefault();
          seekBy(10);
          bumpControls();
          break;
        case "arrowup":
          e.preventDefault();
          if (videoRef.current) {
            const v = Math.min(1, videoRef.current.volume + 0.1);
            videoRef.current.volume = v;
            setVolume(v);
            if (v > 0) {
              videoRef.current.muted = false;
              setMuted(false);
            }
          }
          break;
        case "arrowdown":
          e.preventDefault();
          if (videoRef.current) {
            const v = Math.max(0, videoRef.current.volume - 0.1);
            videoRef.current.volume = v;
            setVolume(v);
          }
          break;
        case "m":
          e.preventDefault();
          toggleMute();
          break;
        case "f":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "t":
          e.preventDefault();
          onToggleTheater();
          break;
        case "a":
          e.preventDefault();
          onToggleAmbient();
          break;
        case "n":
          if (hasNextEpisode) {
            e.preventDefault();
            onNextEpisode();
          }
          break;
        case "p":
          if (hasPrevEpisode) {
            e.preventDefault();
            onPrevEpisode();
          }
          break;
        case "s":
          if (activeSkipSegment) {
            e.preventDefault();
            handleSkipActiveSegment();
          }
          break;
        case "c":
          e.preventDefault();
          void handleCast();
          break;
        case "?":
          e.preventDefault();
          shortcutsDialogRef.current?.showModal();
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    togglePlay,
    seekBy,
    toggleMute,
    toggleFullscreen,
    onToggleTheater,
    onToggleAmbient,
    hasNextEpisode,
    onNextEpisode,
    hasPrevEpisode,
    onPrevEpisode,
    activeSkipSegment,
    handleSkipActiveSegment,
    handleCast,
    bumpControls,
  ]);

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    video.currentTime = pct * duration;
    setCurrentTime(video.currentTime);
  };

  const handleSeekMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime({ time: pct * duration, pct: pct * 100 });
  };

  const selectHlsLevel = (levelIdx: number) => {
    setActiveHlsLevel(levelIdx);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIdx;
    }
    setOpenMenu(null);
  };

  const captionFontSize =
    subtitleSize === "sm"
      ? "text-sm sm:text-base"
      : subtitleSize === "lg"
      ? "text-lg sm:text-2xl"
      : "text-base sm:text-xl";

  const captionColorClass =
    subtitleColor === "yellow"
      ? "text-amber-300"
      : subtitleColor === "cyan"
      ? "text-cyan-300"
      : subtitleColor === "pink"
      ? "text-pink-300"
      : "text-white";

  const captionBgClass =
    subtitleBgOpacity === "none"
      ? "bg-transparent [text-shadow:0_2px_6px_rgba(0,0,0,0.95),0_0_2px_rgba(0,0,0,1)]"
      : subtitleBgOpacity === "low"
      ? "bg-black/40 backdrop-blur-xs"
      : subtitleBgOpacity === "high"
      ? "bg-black/90 backdrop-blur-md"
      : "bg-black/70 backdrop-blur-md";

  const captionBottomClass =
    subtitlePosition === "raised"
      ? controlsVisible
        ? "bottom-26 sm:bottom-32"
        : "bottom-14 sm:bottom-20"
      : controlsVisible
      ? "bottom-20 sm:bottom-24"
      : "bottom-6 sm:bottom-10";

  const playedPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPct = duration > 0 ? (bufferedEnd / duration) * 100 : 0;

  return (
    <div className="relative">
      {/* Ambient Cinema Mode Glow */}
      {ambientMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 sm:-inset-6 -z-10 rounded-[40px] opacity-55 blur-[72px] transition-colors duration-700"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${ambientRgb}, rgba(167, 139, 250, 0.35) 55%, transparent 78%)`,
          }}
        />
      )}

      {/* Player Shell */}
      <div
        ref={containerRef}
        onMouseMove={bumpControls}
        onMouseLeave={() => {
          if (playing && !openMenu) setControlsVisible(false);
        }}
        className={`keep-dark relative w-full aspect-video bg-black overflow-hidden border border-white/15 shadow-2xl select-none ${
          isFullscreen ? "rounded-none" : "rounded-3xl"
        }`}
      >
        <video
          ref={videoRef}
          poster={poster}
          playsInline
          disableRemotePlayback={false}
          {...({ "x-webkit-airplay": "allow" } as Record<string, string>)}
          onClick={() => {
            if (openMenu) {
              setOpenMenu(null);
            } else {
              togglePlay();
            }
          }}
          onDoubleClick={toggleFullscreen}
          onPlay={() => setPlaying(true)}
          onPause={() => {
            setPlaying(false);
            setControlsVisible(true);
          }}
          onWaiting={() => setBuffering(true)}
          onCanPlay={() => setBuffering(false)}
          onLoadedMetadata={() => {
            const video = videoRef.current;
            if (!video) return;
            setDuration(video.duration || 0);
            video.playbackRate = playbackRate;
            if (
              !initialSeekAppliedRef.current &&
              initialTime > 5 &&
              video.duration > initialTime + 10
            ) {
              video.currentTime = initialTime;
              initialSeekAppliedRef.current = true;
            }
          }}
          onTimeUpdate={() => {
            const video = videoRef.current;
            if (!video) return;
            const nowTime = video.currentTime;
            if (autoSkipIntro && validSkipSegments.length > 0) {
              const seg = validSkipSegments.find(
                (s) =>
                  s.source === "introdb" &&
                  (s.type === "intro" || s.type === "recap") &&
                  nowTime >= s.start &&
                  nowTime < s.end - 1
              );
              if (seg) {
                const segKey = `${seg.type}-${seg.start}`;
                if (!autoSkippedKeysRef.current.has(segKey)) {
                  autoSkippedKeysRef.current.add(segKey);
                  video.currentTime = Math.min(video.duration || seg.end, seg.end);
                  setCurrentTime(video.currentTime);
                  return;
                }
              }
            }
            if (autoSkipOutro && validSkipSegments.length > 0) {
              const seg = validSkipSegments.find(
                (s) =>
                  s.source === "introdb" &&
                  (s.type === "outro" || s.type === "post_credits") &&
                  nowTime >= s.start &&
                  nowTime < s.end - 1
              );
              if (seg) {
                const segKey = `${seg.type}-${seg.start}`;
                if (!autoSkippedKeysRef.current.has(segKey)) {
                  autoSkippedKeysRef.current.add(segKey);
                  video.currentTime = Math.min(video.duration || seg.end, seg.end);
                  setCurrentTime(video.currentTime);
                  return;
                }
              }
            }
            setCurrentTime(nowTime);
            if (video.buffered.length > 0) {
              setBufferedEnd(video.buffered.end(video.buffered.length - 1));
            }
            const now = Date.now();
            if (onProgress && now - lastSavedRef.current > 4000 && video.duration > 0) {
              lastSavedRef.current = now;
              onProgress(nowTime, video.duration);
            }
          }}
          onEnded={() => {
            setPlaying(false);
            setControlsVisible(true);
            if (onProgress && duration > 0) {
              onProgress(duration, duration);
            }
            if (autoNext && hasNextEpisode) {
              setNextCountdown(7);
            }
          }}
          onError={() => {
            if (activeSource) onStreamFailure?.();
          }}
          className="h-full w-full object-contain bg-black"
        >
          {isRemoteCasting && selectedSubIdx >= 0 && subtitles[selectedSubIdx] && (
            <track
              kind="subtitles"
              default
              src={`/api/subtitle?url=${encodeURIComponent(subtitles[selectedSubIdx].url)}`}
              label={subtitles[selectedSubIdx].label}
              srcLang={subtitles[selectedSubIdx].language || "en"}
            />
          )}
        </video>

        {/* Custom Subtitles Overlay */}
        {activeCaptionText && (
          <div
            aria-live="off"
            className={`pointer-events-none absolute inset-x-4 flex justify-center transition-all duration-200 ${captionBottomClass}`}
          >
            <div
              className={`px-3.5 py-1.5 rounded-xl font-semibold text-center whitespace-pre-line shadow-lg max-w-[90%] leading-snug ${captionBgClass} ${captionColorClass} ${captionFontSize}`}
            >
              {activeCaptionText}
            </div>
          </div>
        )}

        {/* Cast / AirPlay Hint Toast */}
        {castHint && (
          <div className="absolute top-14 right-4 z-30 max-w-xs px-3.5 py-2 rounded-2xl bg-black/85 border border-[#ff6b9d]/40 text-xs text-slate-100 shadow-xl backdrop-blur-md">
            {castHint}
          </div>
        )}

        {/* IntroDB Floating Skip Button */}
        {activeSkipSegment && !nextCountdown && (
          <div
            className={`absolute right-4 sm:right-6 z-20 flex items-center gap-1.5 transition-all duration-200 ${
              controlsVisible ? "bottom-20 sm:bottom-24" : "bottom-6 sm:bottom-8"
            }`}
          >
            <button
              type="button"
              onClick={handleSkipActiveSegment}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full sakura-gradient-btn text-xs sm:text-sm font-semibold text-white shadow-xl cursor-pointer"
            >
              <SkipForward className="h-4 w-4" />
              {activeSkipSegment.label}
              <kbd className="hidden sm:inline-block rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] font-mono">
                S
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => {
                const key = `${activeSkipSegment.type}-${activeSkipSegment.start}`;
                setDismissedSkipKeys((prev) =>
                  prev.includes(key) ? prev : [...prev, key]
                );
              }}
              aria-label={`Dismiss ${activeSkipSegment.label}`}
              title="Dismiss"
              className="p-2 rounded-full bg-black/75 border border-white/15 text-slate-300 hover:text-white hover:bg-black/90 shadow-lg cursor-pointer backdrop-blur-md"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Centered Play / Pause Overlay Button */}
        {!loadingStream && !buffering && !streamError && nextCountdown === null && !openMenu && (
          <div
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-200 ${
              !playing || controlsVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (openMenu) {
                  setOpenMenu(null);
                  return;
                }
                togglePlay();
                bumpControls();
              }}
              aria-label={playing ? "Pause video" : "Play video"}
              className={`h-16 w-16 sm:h-20 sm:w-20 rounded-full flex items-center justify-center border border-white/25 backdrop-blur-xl shadow-2xl transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
                !playing || controlsVisible ? "pointer-events-auto" : "pointer-events-none"
              } ${
                playing
                  ? "bg-black/45 text-white hover:bg-black/60 hover:border-[#ff6b9d]/60"
                  : "sakura-gradient-btn text-white shadow-[#ff6b9d]/40"
              }`}
            >
              {playing ? (
                <Pause className="h-7 w-7 sm:h-8 sm:w-8 fill-white" />
              ) : (
                <Play className="h-7 w-7 sm:h-8 sm:w-8 fill-white ml-1" />
              )}
            </button>
          </div>
        )}

        {/* Loading / Error State */}
        {(loadingStream || buffering) && !streamError && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/45 backdrop-blur-xs">
            <Loader2 className="h-10 w-10 text-[#ff6b9d] animate-spin" />
            <span className="text-xs sm:text-sm font-medium text-slate-200">
              {loadingStream ? "Loading your episode..." : "Buffering..."}
            </span>
          </div>
        )}

        {streamError && !loadingStream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 backdrop-blur-md p-6 text-center">
            <p className="text-sm sm:text-base font-semibold text-rose-300">
              {streamError}
            </p>
            <p className="text-xs text-slate-400 max-w-md">
              Try switching providers below (e.g. Kitsune, Shogun, Ronin, Sakura) or toggling Sub / Dub.
            </p>
          </div>
        )}

        {/* Auto-Next Countdown Overlay */}
        {nextCountdown !== null && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-md z-20 p-4">
            <div className="glass-panel-strong rounded-3xl p-6 max-w-sm w-full text-center space-y-4">
              <p className="text-xs uppercase tracking-wider text-[#ff6b9d] font-semibold">
                Up Next
              </p>
              <h3 className="font-display text-lg font-bold text-white">
                {title} — Episode {episode + 1}
              </h3>
              <p className="text-sm text-slate-300">
                Starting in <span className="font-bold text-white">{nextCountdown}s</span>
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setNextCountdown(null)}
                  className="px-4 py-2 rounded-xl glass-pill text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNextCountdown(null);
                    onNextEpisode();
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl sakura-gradient-btn text-xs font-semibold text-white cursor-pointer"
                >
                  Play Now <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Top Overlay Header */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 p-3 sm:p-4 bg-gradient-to-b from-black/80 via-black/35 to-transparent flex items-center justify-between gap-3 transition-opacity duration-300 ${
            controlsVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              {title} — Episode {episode}
            </p>
            {activeSource && (
              <p className="text-[11px] text-slate-300 truncate">
                {providerLabel || "HD Stream"} • {activeSource.quality}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => shortcutsDialogRef.current?.showModal()}
            aria-label="Keyboard shortcuts"
            className="pointer-events-auto p-2 rounded-xl bg-black/50 backdrop-blur-md border border-white/10 text-slate-200 hover:text-white cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom Glass Control Bar */}
        <div
          className={`absolute inset-x-0 bottom-0 z-30 p-2.5 sm:p-4 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-300 ${
            controlsVisible ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          {/* Timeline Seek Bar */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Seek timeline"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            onClick={handleSeekClick}
            onMouseMove={handleSeekMove}
            onMouseLeave={() => setHoverTime(null)}
            className="group/seek relative h-5 flex items-center cursor-pointer mb-1.5"
          >
            {hoverTime && (
              <span
                className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded-md bg-black/85 border border-white/15 text-[11px] font-mono text-white pointer-events-none"
                style={{ left: `${hoverTime.pct}%` }}
              >
                {formatTimeSeconds(hoverTime.time)}
              </span>
            )}
            <div className="relative w-full h-1.5 group-hover/seek:h-2 transition-all rounded-full bg-white/20 overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-white/30"
                style={{ width: `${bufferedPct}%` }}
              />
              {duration > 0 &&
                validSkipSegments.map((seg) => {
                  const left = Math.max(0, Math.min(100, (seg.start / duration) * 100));
                  const width = Math.max(
                    0.8,
                    Math.min(100 - left, ((seg.end - seg.start) / duration) * 100)
                  );
                  const color =
                    seg.type === "intro"
                      ? "bg-[#ff6b9d]/85"
                      : seg.type === "recap"
                      ? "bg-amber-400/85"
                      : "bg-[#a78bfa]/85";
                  return (
                    <div
                      key={`${seg.type}-${seg.start}`}
                      title={`${seg.label} (${formatTimeSeconds(seg.start)}–${formatTimeSeconds(seg.end)})`}
                      className={`absolute inset-y-0 z-10 pointer-events-none ${color}`}
                      style={{ left: `${left}%`, width: `${width}%` }}
                    />
                  );
                })}
              <div
                className="absolute inset-y-0 left-0 z-20 bg-gradient-to-r from-[#ff6b9d] to-[#a78bfa]"
                style={{ width: `${playedPct}%` }}
              />
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex items-center justify-between gap-1 sm:gap-2 rounded-2xl bg-black/45 backdrop-blur-xl border border-white/10 px-2 sm:px-3.5 py-1.5">
            <div className="flex items-center gap-0.5 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "Pause" : "Play"}
                className="p-1.5 sm:p-2 rounded-xl hover:bg-white/10 text-white cursor-pointer"
              >
                {playing ? (
                  <Pause className="h-4 w-4 sm:h-5 sm:w-5 fill-white" />
                ) : (
                  <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-white" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                aria-label="Rewind 10 seconds"
                className="hidden sm:inline-flex p-1.5 rounded-xl hover:bg-white/10 text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                aria-label="Forward 10 seconds"
                className="hidden sm:inline-flex p-1.5 rounded-xl hover:bg-white/10 text-slate-200 cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
              </button>

              {/* Volume */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? "Unmute" : "Mute"}
                  className="p-1.5 rounded-xl hover:bg-white/10 text-slate-200 cursor-pointer"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  aria-label="Volume"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setVolume(val);
                    if (videoRef.current) {
                      videoRef.current.volume = val;
                      videoRef.current.muted = val === 0;
                      setMuted(val === 0);
                    }
                  }}
                  className="hidden md:block w-16 accent-[#ff6b9d] cursor-pointer"
                />
              </div>

              <span className="text-[11px] sm:text-xs font-mono text-slate-300 ml-0.5 sm:ml-1 whitespace-nowrap tabular-nums">
                {formatTimeSeconds(currentTime)} / {formatTimeSeconds(duration)}
              </span>
            </div>

            {/* Right Controls */}
            <div className="relative flex items-center gap-0.5 sm:gap-1 shrink-0">
              {/* Captions */}
              <button
                type="button"
                onClick={() =>
                  setOpenMenu((m) => (m === "captions" ? null : "captions"))
                }
                aria-label="Subtitles"
                className={`p-1.5 sm:p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer ${
                  selectedSubIdx >= 0 ? "text-[#ff6b9d]" : "text-slate-300"
                }`}
              >
                <Captions className="h-4 w-4" />
              </button>

              {/* Speed */}
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === "speed" ? null : "speed"))}
                className="hidden sm:inline-flex px-2 py-1 rounded-xl hover:bg-white/10 text-xs font-mono text-slate-200 cursor-pointer"
              >
                {playbackRate}x
              </button>

              {/* Quality / Source */}
              <button
                type="button"
                onClick={() =>
                  setOpenMenu((m) => (m === "quality" ? null : "quality"))
                }
                aria-label="Quality settings"
                className="p-1.5 sm:p-2 rounded-xl hover:bg-white/10 text-slate-200 cursor-pointer"
              >
                <Settings className="h-4 w-4" />
              </button>

              {/* Ambient Mode */}
              <button
                type="button"
                onClick={onToggleAmbient}
                title="Toggle Ambient Cinema Glow (A)"
                aria-label="Toggle Ambient Cinema Glow"
                className={`hidden sm:inline-flex p-1.5 sm:p-2 rounded-xl hover:bg-white/10 cursor-pointer ${
                  ambientMode ? "text-[#ff6b9d]" : "text-slate-400"
                }`}
              >
                <Sparkles className="h-4 w-4" />
              </button>

              {/* Theater Mode */}
              <button
                type="button"
                onClick={onToggleTheater}
                title="Theater Mode (T)"
                aria-label="Toggle Theater Mode"
                className={`hidden lg:inline-flex p-1.5 sm:p-2 rounded-xl hover:bg-white/10 cursor-pointer ${
                  theaterMode ? "text-[#a78bfa]" : "text-slate-300"
                }`}
              >
                <Monitor className="h-4 w-4" />
              </button>

              {/* PiP */}
              <button
                type="button"
                onClick={() => void togglePiP()}
                aria-label="Picture in Picture"
                className="hidden sm:inline-flex p-1.5 sm:p-2 rounded-xl hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <PictureInPicture2 className="h-4 w-4" />
              </button>

              {/* Cast / AirPlay */}
              <button
                type="button"
                onClick={() => void handleCast()}
                title={
                  isRemoteCasting
                    ? "Casting Active (C)"
                    : canCast
                    ? "Cast / AirPlay (C)"
                    : "Cast to TV (C)"
                }
                aria-label="Cast or AirPlay"
                className={`p-1.5 sm:p-2 rounded-xl hover:bg-white/10 cursor-pointer transition-colors ${
                  isRemoteCasting ? "text-[#ff6b9d]" : "text-slate-300"
                }`}
              >
                <Cast className="h-4 w-4" />
              </button>

              {/* Fullscreen */}
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                className="p-1.5 sm:p-2 rounded-xl hover:bg-white/10 text-white cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="h-4 w-4" />
                ) : (
                  <Maximize className="h-4 w-4" />
                )}
              </button>

              {/* Popover Menus */}
              {openMenu === "captions" && (
                <div className="absolute right-0 bottom-12 w-64 max-w-[calc(100vw-2rem)] max-h-52 sm:max-h-72 overflow-y-auto sakura-scroll glass-panel-strong rounded-2xl p-2.5 space-y-1.5 z-40">
                  <p className="px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Subtitles
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setUserSubOverride(-1);
                      setOpenMenu(null);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    <span>Off</span>
                    {selectedSubIdx === -1 && <Check className="h-3.5 w-3.5 text-[#ff6b9d]" />}
                  </button>
                  <div className="max-h-36 overflow-y-auto sakura-scroll space-y-0.5">
                    {subtitles.map((sub, i) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setUserSubOverride(i);
                          setOpenMenu(null);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        <span className="truncate">{sub.label}</span>
                        {selectedSubIdx === i && (
                          <Check className="h-3.5 w-3.5 text-[#ff6b9d] shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 mt-1 border-t border-white/10 space-y-2 px-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">Size</span>
                      <div className="flex gap-1">
                        {(["sm", "md", "lg"] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => onChangeSubtitleSize(sz)}
                            className={`px-2 py-0.5 rounded-lg text-[11px] uppercase cursor-pointer ${
                              subtitleSize === sz
                                ? "bg-[#ff6b9d]/30 text-white"
                                : "bg-white/5 text-slate-400"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">Color</span>
                      <div className="flex gap-1.5">
                        {(
                          [
                            { id: "white", dot: "bg-white" },
                            { id: "yellow", dot: "bg-amber-300" },
                            { id: "cyan", dot: "bg-cyan-300" },
                            { id: "pink", dot: "bg-pink-300" },
                          ] as const
                        ).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onChangeSubtitleColor(c.id)}
                            aria-label={`Subtitle color ${c.id}`}
                            className={`h-5 w-5 rounded-full flex items-center justify-center border cursor-pointer ${
                              subtitleColor === c.id
                                ? "border-[#ff6b9d] scale-110"
                                : "border-white/20 opacity-80"
                            }`}
                          >
                            <span className={`h-3 w-3 rounded-full ${c.dot}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">Background</span>
                      <div className="flex gap-1">
                        {(
                          [
                            { id: "none", label: "Off" },
                            { id: "low", label: "Low" },
                            { id: "medium", label: "Med" },
                            { id: "high", label: "High" },
                          ] as const
                        ).map((bg) => (
                          <button
                            key={bg.id}
                            type="button"
                            onClick={() => onChangeSubtitleBgOpacity(bg.id)}
                            className={`px-1.5 py-0.5 rounded-lg text-[10px] cursor-pointer ${
                              subtitleBgOpacity === bg.id
                                ? "bg-[#ff6b9d]/30 text-white"
                                : "bg-white/5 text-slate-400"
                            }`}
                          >
                            {bg.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">Position</span>
                      <div className="flex gap-1">
                        {(
                          [
                            { id: "bottom", label: "Bottom" },
                            { id: "raised", label: "Raised" },
                          ] as const
                        ).map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => onChangeSubtitlePosition(pos.id)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] cursor-pointer ${
                              subtitlePosition === pos.id
                                ? "bg-[#ff6b9d]/30 text-white"
                                : "bg-white/5 text-slate-400"
                            }`}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {openMenu === "speed" && (
                <div className="absolute right-0 bottom-12 w-36 max-w-[calc(100vw-2rem)] glass-panel-strong rounded-2xl p-2 space-y-0.5 z-40">
                  <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Speed
                  </p>
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => {
                        setPlaybackRate(rate);
                        if (videoRef.current) videoRef.current.playbackRate = rate;
                        setOpenMenu(null);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                    >
                      <span>{rate}x</span>
                      {playbackRate === rate && (
                        <Check className="h-3.5 w-3.5 text-[#ff6b9d]" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {openMenu === "quality" && (
                <div className="absolute right-0 bottom-12 w-60 max-w-[calc(100vw-2rem)] max-h-52 sm:max-h-72 overflow-y-auto sakura-scroll glass-panel-strong rounded-2xl p-2 space-y-1 z-40">
                  {hlsLevels.length > 0 && (
                    <>
                      <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Stream Quality
                      </p>
                      <button
                        type="button"
                        onClick={() => selectHlsLevel(-1)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        <span>Auto</span>
                        {activeHlsLevel === -1 && (
                          <Check className="h-3.5 w-3.5 text-[#ff6b9d]" />
                        )}
                      </button>
                      {hlsLevels.map((lvl) => (
                        <button
                          key={lvl.index}
                          type="button"
                          onClick={() => selectHlsLevel(lvl.index)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                        >
                          <span>{lvl.label}</span>
                          {activeHlsLevel === lvl.index && (
                            <Check className="h-3.5 w-3.5 text-[#ff6b9d]" />
                          )}
                        </button>
                      ))}
                    </>
                  )}

                  {sources.length > 1 && (
                    <>
                      <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-t border-white/10">
                        Streams
                      </p>
                      <div className="max-h-40 overflow-y-auto sakura-scroll space-y-0.5">
                        {sources.map((src, idx) => (
                          <button
                            key={src.id || idx}
                            type="button"
                            onClick={() => {
                              onSelectSource(idx);
                              setOpenMenu(null);
                            }}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-slate-200 hover:bg-white/10 cursor-pointer"
                          >
                            <span className="truncate">
                              Stream {idx + 1}
                              {src.quality ? ` • ${src.quality}` : ""}
                            </span>
                            {idx === activeSourceIndex && (
                              <Check className="h-3.5 w-3.5 text-[#ff6b9d] shrink-0" />
                            )}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Keyboard Shortcuts <dialog> */}
      <dialog
        ref={shortcutsDialogRef}
        closedby="any"
        aria-labelledby="shortcuts-title"
        className="sakura-dialog w-full max-w-md"
      >
        <div className="glass-panel-strong rounded-3xl p-6 space-y-4 border border-white/15">
          <div className="flex items-center justify-between">
            <h1 id="shortcuts-title" className="font-display text-lg font-bold text-white">
              Player Shortcuts
            </h1>
            <button
              type="button"
              autoFocus
              onClick={() => void closeTopLayerDialog(shortcutsDialogRef.current)}
              aria-label="Close shortcuts"
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {[
              ["Space / K", "Play / Pause"],
              ["← / →", "Seek ±5s"],
              ["J / L", "Seek ±10s"],
              ["↑ / ↓", "Volume"],
              ["M", "Mute / Unmute"],
              ["F", "Fullscreen"],
              ["T", "Theater Mode"],
              ["A", "Ambient Glow"],
              ["N / P", "Next / Prev Episode"],
              ["S", "Skip Intro / Outro"],
              ["C", "Cast / AirPlay"],
              ["?", "Shortcuts Help"],
            ].map(([key, desc]) => (
              <div
                key={key}
                className="flex items-center justify-between p-2 rounded-xl bg-white/[0.04] border border-white/[0.07]"
              >
                <span className="text-slate-300">{desc}</span>
                <kbd className="px-2 py-0.5 rounded-md bg-white/10 font-mono text-[11px] text-[#ff6b9d]">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </dialog>
    </div>
  );
}
