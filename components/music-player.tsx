"use client";

import { useEffect, useRef, useState } from "react";
import { Music2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { extractYouTubeId, getYouTubeEmbedUrl, isYouTubeUrl } from "@/lib/youtube";

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Compact soundtrack bar. `started` flips to true once the visitor clicks the
 * enter screen, which gives the page the user activation browsers require
 * before audio with sound may play.
 */
export function MusicPlayer({
  url,
  title,
  artist,
  started,
}: {
  url: string;
  title: string | null;
  artist: string | null;
  started: boolean;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const youTube = isYouTubeUrl(url) && Boolean(extractYouTubeId(url));

  useEffect(() => {
    const element = audio.current;
    if (!started || !element) return;
    element.volume = 0.5;
    element.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [started]);

  if (youTube) {
    return (
      <div className="bio-music">
        <div className="bio-music-row">
          <span className="bio-music-cover"><Music2 size={16} /></span>
          <span className="bio-music-meta">
            <strong>{title || "Profile soundtrack"}</strong>
            <small>{artist || "YouTube"}</small>
          </span>
        </div>
        {started && (
          <iframe
            className="bio-music-yt"
            src={getYouTubeEmbedUrl(url, { autoplay: true })}
            title="Profile soundtrack"
            allow="autoplay; encrypted-media"
          />
        )}
      </div>
    );
  }

  async function toggle() {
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

  return (
    <div className="bio-music">
      <div className="bio-music-row">
        <button
          type="button"
          className="bio-music-cover is-button"
          aria-label={playing ? "Pause music" : "Play music"}
          onClick={toggle}
        >
          {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
        </button>
        <span className="bio-music-meta">
          <strong>{title || "Untitled track"}</strong>
          <small>{artist || "Unknown artist"}</small>
        </span>
        <button
          type="button"
          className="bio-icon-button"
          aria-label={muted ? "Unmute" : "Mute"}
          onClick={() => {
            if (!audio.current) return;
            audio.current.muted = !muted;
            setMuted(!muted);
          }}
        >
          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
      </div>
      <div className="bio-music-progress">
        <span>{formatTime(progress)}</span>
        <input
          type="range"
          aria-label="Track position"
          min={0}
          max={duration || 1}
          step={0.1}
          value={progress}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (audio.current) audio.current.currentTime = next;
            setProgress(next);
          }}
        />
        <span>{formatTime(duration)}</span>
      </div>
      <audio
        ref={audio}
        src={url}
        loop
        preload="metadata"
        onLoadedMetadata={(event) =>
          setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)
        }
        onTimeUpdate={(event) => setProgress(event.currentTarget.currentTime)}
      />
    </div>
  );
}
