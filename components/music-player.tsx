"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Music2, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { extractYouTubeId, extractYouTubeParams, isYouTubeUrl } from "@/lib/youtube";
import type { AudioTrack } from "@/lib/validation";

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
};

type YTPlayerStateEvent = { data: number };
type YTConstructor = new (
  element: HTMLElement | string,
  options: {
    width?: string | number;
    height?: string | number;
    videoId: string;
    playerVars?: Record<string, string | number | undefined>;
    events?: {
      onReady?: (event: { target: YTPlayer }) => void;
      onStateChange?: (event: YTPlayerStateEvent) => void;
    };
  },
) => YTPlayer;

declare global {
  interface Window {
    YT?: {
      Player?: YTConstructor;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearInterval(poll);
      resolve();
    };

    const existing = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof existing === "function") existing();
      finish();
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    }

    const poll = window.setInterval(() => {
      if (window.YT?.Player) finish();
    }, 150);
  });

  return ytApiPromise;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function trackLabel(track: AudioTrack) {
  if (track.artist && track.title) return `${track.artist} - ${track.title}`;
  return track.title || track.artist || "Untitled track";
}

function resolveCover(track: AudioTrack, ytId: string | null) {
  if (track.coverUrl) return track.coverUrl;
  if (ytId) return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  return null;
}

/**
 * guns.lol-style audio player bar with album artwork (auto-fetched from YouTube
 * when playing a YouTube link), peeking spinning vinyl disc, glowing title,
 * thin interactive seek bar, and multi-track prev / play-pause / next.
 *
 * YouTube links are played via a hidden IFrame Player API instance so the card
 * always keeps the exact sleek single-row guns.lol appearance.
 */
export function MusicPlayer({
  tracks,
  url,
  title,
  artist,
  started,
  muted: externalMuted,
  volume: externalVolume = 0.55,
  onToggleMute,
  showVinyl = true,
  standalone = false,
}: {
  tracks?: AudioTrack[];
  url?: string | null;
  title?: string | null;
  artist?: string | null;
  started: boolean;
  muted?: boolean;
  volume?: number;
  onToggleMute?: () => void;
  showVinyl?: boolean;
  standalone?: boolean;
}) {
  const playlist = useMemo<AudioTrack[]>(() => {
    if (tracks && tracks.length > 0) return tracks;
    if (url) {
      return [
        {
          id: "primary-track",
          url,
          title: title ?? null,
          artist: artist ?? null,
          coverUrl: null,
        },
      ];
    }
    return [];
  }, [tracks, url, title, artist]);

  const audio = useRef<HTMLAudioElement>(null);
  const ytContainerId = useId().replace(/:/g, "");
  const ytMountRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<YTPlayer | null>(null);
  const ytReadyRef = useRef(false);

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [internalMuted, setInternalMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const safeIndex = playlist.length > 0 ? index % playlist.length : 0;
  const current = playlist[safeIndex];
  const muted = externalMuted !== undefined ? externalMuted : internalMuted;
  const hasMultiple = playlist.length > 1;
  const youTube = current ? isYouTubeUrl(current.url) && Boolean(extractYouTubeId(current.url)) : false;
  const ytParams = useMemo(
    () => (current && youTube ? extractYouTubeParams(current.url) : null),
    [current, youTube],
  );
  const ytId = ytParams?.id ?? null;
  const snippetStart = ytParams?.start ?? 0;
  const snippetEnd = ytParams?.end;

  const startedRef = useRef(started);
  const mutedRef = useRef(muted);
  const volumeRef = useRef(externalVolume);
  const hasMultipleRef = useRef(hasMultiple);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);
  useEffect(() => {
    volumeRef.current = externalVolume;
  }, [externalVolume]);
  useEffect(() => {
    hasMultipleRef.current = hasMultiple;
  }, [hasMultiple]);

  // Direct HTML5 audio & YouTube mute/volume sync
  useEffect(() => {
    const safeVol = Math.max(0, Math.min(1, externalVolume));
    const element = audio.current;
    if (element) {
      element.muted = muted;
      element.volume = safeVol;
    }
    if (ytReadyRef.current && ytPlayerRef.current) {
      ytPlayerRef.current.setVolume(Math.round(safeVol * 100));
      if (muted || safeVol === 0) ytPlayerRef.current.mute();
      else ytPlayerRef.current.unMute();
    }
  }, [muted, externalVolume, safeIndex]);

  // Direct HTML5 audio autoplay on enter / track change
  useEffect(() => {
    const element = audio.current;
    if (!started || !element || youTube) return;
    element.volume = 0.5;
    element.muted = mutedRef.current;
    element
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  }, [started, safeIndex, current?.url, youTube]);

  // Hidden YouTube IFrame Player API controller
  useEffect(() => {
    if (!youTube || !ytId) return;
    let cancelled = false;
    ytReadyRef.current = false;

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !ytMountRef.current || !window.YT?.Player) return;
      const mount = document.createElement("div");
      mount.id = `yt-audio-${ytContainerId}-${safeIndex}`;
      ytMountRef.current.innerHTML = "";
      ytMountRef.current.appendChild(mount);

      const player = new window.YT.Player(mount, {
        width: 200,
        height: 200,
        videoId: ytId,
        playerVars: {
          autoplay: startedRef.current ? 1 : 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
          start: snippetStart || 0,
          ...(snippetEnd ? { end: snippetEnd } : {}),
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            ytPlayerRef.current = event.target;
            ytReadyRef.current = true;
            event.target.setVolume(55);
            if (mutedRef.current) event.target.mute();
            else event.target.unMute();
            const rawDur = event.target.getDuration();
            if (snippetEnd && snippetEnd > snippetStart) {
              setDuration(snippetEnd - snippetStart);
            } else if (Number.isFinite(rawDur) && rawDur > 0) {
              setDuration(rawDur - snippetStart);
            }
            if (startedRef.current) {
              event.target.playVideo();
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const states = window.YT?.PlayerState;
            if (!states) return;
            if (event.data === states.PLAYING) {
              setPlaying(true);
              const rawDur = ytPlayerRef.current?.getDuration() ?? 0;
              if (snippetEnd && snippetEnd > snippetStart) {
                setDuration(snippetEnd - snippetStart);
              } else if (Number.isFinite(rawDur) && rawDur > 0) {
                setDuration(rawDur - snippetStart);
              }
            } else if (event.data === states.PAUSED) {
              setPlaying(false);
            } else if (event.data === states.ENDED) {
              if (hasMultipleRef.current) {
                setProgress(0);
                setDuration(0);
                setIndex((prev) => (prev + 1) % playlist.length);
              } else if (ytPlayerRef.current) {
                ytPlayerRef.current.seekTo(snippetStart, true);
                ytPlayerRef.current.playVideo();
              }
            }
          },
        },
      });
      ytPlayerRef.current = player;
    });

    return () => {
      cancelled = true;
      ytReadyRef.current = false;
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // Ignore player teardown errors
      }
      ytPlayerRef.current = null;
    };
  }, [youTube, ytId, ytContainerId, safeIndex, snippetStart, snippetEnd, playlist.length]);

  // Start YouTube playback once visitor clicks the enter screen
  useEffect(() => {
    if (!started || !youTube || !ytReadyRef.current || !ytPlayerRef.current) return;
    try {
      ytPlayerRef.current.playVideo();
    } catch {
      // Ignore autoplay errors
    }
  }, [started, youTube]);

  // Poll YouTube progress bar while playing
  useEffect(() => {
    if (!youTube || !playing) return;
    const timer = window.setInterval(() => {
      const player = ytPlayerRef.current;
      if (!player || !ytReadyRef.current) return;
      try {
        const rawTime = player.getCurrentTime();
        const rawDur = player.getDuration();
        const adjustedTime = Math.max(0, rawTime - snippetStart);
        const adjustedDur =
          snippetEnd && snippetEnd > snippetStart
            ? snippetEnd - snippetStart
            : Math.max(0, rawDur - snippetStart);

        setProgress(adjustedTime);
        if (adjustedDur > 0) setDuration(adjustedDur);

        if (snippetEnd && rawTime >= snippetEnd - 0.15) {
          if (hasMultipleRef.current) {
            setProgress(0);
            setDuration(0);
            setIndex((prev) => (prev + 1) % playlist.length);
          } else {
            player.seekTo(snippetStart, true);
          }
        }
      } catch {
        // Ignore polling errors while player swaps
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [youTube, playing, snippetStart, snippetEnd, playlist.length]);

  if (!current) return null;

  const pct = duration > 0 ? Math.min(100, (progress / duration) * 100) : 0;
  const displayName = trackLabel(current);
  const coverUrl = resolveCover(current, ytId);
  const isYtThumb = Boolean(coverUrl && coverUrl.includes("i.ytimg.com/vi/"));

  function prevTrack() {
    if (!playlist.length) return;
    setProgress(0);
    setDuration(0);
    setIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
  }

  function nextTrack() {
    if (!playlist.length) return;
    setProgress(0);
    setDuration(0);
    setIndex((prev) => (prev + 1) % playlist.length);
  }

  async function togglePlay() {
    if (youTube) {
      const player = ytPlayerRef.current;
      if (!player || !ytReadyRef.current) return;
      if (playing) {
        player.pauseVideo();
        setPlaying(false);
      } else {
        player.playVideo();
        setPlaying(true);
      }
      return;
    }

    const element = audio.current;
    if (!element) return;
    if (element.paused) {
      await element.play().catch(() => undefined);
      setPlaying(!element.paused);
    } else {
      element.pause();
      setPlaying(false);
    }
  }

  function handleSeek(next: number) {
    setProgress(next);
    if (youTube) {
      if (ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.seekTo(snippetStart + next, true);
      }
    } else if (audio.current) {
      audio.current.currentTime = next;
    }
  }

  function handleMuteClick() {
    if (onToggleMute) {
      onToggleMute();
    } else {
      const next = !muted;
      setInternalMuted(next);
      if (audio.current) audio.current.muted = next;
      if (ytPlayerRef.current && ytReadyRef.current) {
        if (next) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      }
    }
  }

  const rootClass = `bio-music guns-player${standalone ? " is-standalone" : ""}${playing ? " is-playing" : ""}`;

  return (
    <div className={rootClass}>
      <div className="guns-player-main">
        <div className="guns-cover-wrap">
          <div className="guns-cover">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={displayName}
                className={isYtThumb ? "is-yt-thumb" : undefined}
              />
            ) : (
              <Music2 size={20} />
            )}
          </div>
          {showVinyl && (
            <span className={`guns-vinyl${playing ? " is-spinning" : ""}`} aria-hidden="true">
              <span className="guns-vinyl-label" />
            </span>
          )}
        </div>

        <div className="guns-player-body">
          <div className="guns-title-row">
            <div className="guns-track-title" title={displayName}>
              {displayName}
            </div>
            <span className="guns-eq" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
          </div>
          <div className="guns-progress-row">
            <span className="guns-time">{formatTime(progress)}</span>
            <div className="guns-range-wrap">
              <div className="guns-range-track">
                <div className="guns-range-fill" style={{ width: `${pct}%` }} />
              </div>
              <input
                type="range"
                aria-label="Track position"
                min={0}
                max={duration || 1}
                step={0.1}
                value={progress}
                onChange={(event) => handleSeek(Number(event.target.value))}
              />
            </div>
            <span className="guns-time">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="guns-controls">
          <button
            type="button"
            className="guns-ctrl-btn"
            onClick={() => {
              if (hasMultiple) {
                prevTrack();
              } else {
                handleSeek(0);
              }
            }}
            aria-label={hasMultiple ? "Previous track" : "Restart track"}
          >
            <SkipBack size={16} fill="currentColor" />
          </button>
          <button
            type="button"
            className="guns-ctrl-btn is-play"
            onClick={togglePlay}
            aria-label={playing ? "Pause music" : "Play music"}
          >
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
          <button
            type="button"
            className="guns-ctrl-btn"
            onClick={() => {
              if (hasMultiple) {
                nextTrack();
              } else {
                handleSeek(0);
              }
            }}
            aria-label={hasMultiple ? "Next track" : "Replay track"}
          >
            <SkipForward size={16} fill="currentColor" />
          </button>
          {!standalone && onToggleMute === undefined && (
            <button
              type="button"
              className="guns-ctrl-btn is-mute"
              onClick={handleMuteClick}
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          )}
        </div>
      </div>

      {youTube ? (
        <div
          ref={ytMountRef}
          aria-hidden="true"
          style={{
            position: "fixed",
            width: 200,
            height: 200,
            opacity: 0.001,
            pointerEvents: "none",
            right: 0,
            bottom: 0,
            zIndex: -1,
            overflow: "hidden",
          }}
        />
      ) : (
        <audio
          ref={audio}
          src={current.url}
          loop={!hasMultiple}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            if (hasMultiple) nextTrack();
          }}
          onLoadedMetadata={(event) =>
            setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)
          }
          onTimeUpdate={(event) => setProgress(event.currentTarget.currentTime)}
        />
      )}
    </div>
  );
}
