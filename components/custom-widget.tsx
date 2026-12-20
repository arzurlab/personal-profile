"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Clock, Copy } from "lucide-react";
import type { LayoutWidget } from "@/lib/validation";

function styleClasses(widget: LayoutWidget, defaultVariant: string) {
  const variant = widget.style?.variant ?? defaultVariant;
  const align = widget.style?.align ?? "center";
  const padding = widget.style?.padding ?? "normal";
  const rounded = widget.style?.rounded ?? "md";
  return `cw-surface-${variant} cw-align-${align} cw-pad-${padding} cw-round-${rounded}`;
}

function isSafeHref(url: string | null | undefined) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function toSpotifyEmbedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.hostname !== "open.spotify.com") return null;
    if (parsed.pathname.startsWith("/embed/")) return parsed.toString();
    const cleanPath = parsed.pathname.replace(/^\/intl-[a-z-]+\//, "/");
    return `https://open.spotify.com/embed${cleanPath}`;
  } catch {
    return null;
  }
}

function SplitFlapTile({ value, label }: { value: string; label: string }) {
  const [prev, setPrev] = useState(value);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (value === prev) return;
    const t = window.setTimeout(() => setPrev(value), 520);
    const bump = window.setTimeout(() => setTick((n) => n + 1), 0);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(bump);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const flipping = value !== prev;

  return (
    <div className="cw-flip-wrap">
      <div className="cw-flip-card" aria-label={`${value} ${label}`}>
        {/* Static top half (NEW value) */}
        <span className="cw-flip-half is-top">
          <span>{value}</span>
        </span>
        {/* Static bottom half (OLD value while flipping) */}
        <span className="cw-flip-half is-bottom">
          <span>{flipping ? prev : value}</span>
        </span>
        {/* Animated flaps */}
        {flipping && (
          <div key={tick} className="cw-flip-anim" aria-hidden="true">
            <span className="cw-flip-half is-top is-flap-top">
              <span>{prev}</span>
            </span>
            <span className="cw-flip-half is-bottom is-flap-bottom">
              <span>{value}</span>
            </span>
          </div>
        )}
        <span className="cw-flip-hinge" aria-hidden="true" />
      </div>
      <small className="cw-flip-label">{label}</small>
    </div>
  );
}

function CountdownWidget({ widget }: { widget: LayoutWidget }) {
  const cfg = widget.config ?? {};
  const targetMs = cfg.targetDate ? Date.parse(cfg.targetDate) : NaN;
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const initial = window.setTimeout(update, 0);
    const id = window.setInterval(update, 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(id);
    };
  }, []);

  const validTarget = Number.isFinite(targetMs);
  const diff = validTarget && now !== null ? Math.max(0, targetMs - now) : 0;
  const isComplete = validTarget && now !== null && diff === 0;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);

  const formattedTarget = validTarget
    ? new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date(targetMs))
    : null;

  const numberStyle = cfg.numberStyle ?? "cards";
  const units = [
    { label: "Days", value: days },
    { label: "Hours", value: hours },
    { label: "Mins", value: minutes },
    { label: "Secs", value: seconds },
  ];

  const customAccent = cfg.badgeColor || undefined;

  return (
    <section
      className={`cw-wrap cw-card cw-countdown ${styleClasses(widget, "tinted")}`}
      style={customAccent ? ({ "--accent": customAccent } as React.CSSProperties) : undefined}
    >
      <div className="cw-countdown-head">
        <span className="cw-countdown-title">
          <Clock size={14} className="cw-countdown-icon" />
          <strong>{cfg.title || "Countdown"}</strong>
        </span>
        {formattedTarget && (
          <span className="cw-countdown-pill">
            {isComplete ? "Live now" : formattedTarget}
          </span>
        )}
      </div>
      {cfg.body && <p className="cw-card-body">{cfg.body}</p>}
      <div className={`cw-countdown-grid is-${numberStyle}${isComplete ? " is-complete" : ""}`}>
        {units.map((unit) => {
          const display = now === null || !validTarget ? "--" : String(unit.value).padStart(2, "0");
          if (numberStyle === "flip") {
            return <SplitFlapTile key={unit.label} value={display} label={unit.label} />;
          }
          return (
            <div key={unit.label} className="cw-countdown-cell">
              <strong className="cw-digit">{display}</strong>
              <small>{unit.label}</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CopyButtonWidget({ widget }: { widget: LayoutWidget }) {
  const cfg = widget.config ?? {};
  const [copied, setCopied] = useState(false);
  const value = cfg.copyValue || cfg.body || cfg.title || "";

  async function handleCopy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`cw-wrap cw-copy-btn ${styleClasses(widget, "tinted")}`}
    >
      <span style={{ display: "grid", gap: 2, textAlign: "left" }}>
        <strong>{cfg.buttonLabel || cfg.title || "Copy text"}</strong>
        {value && <small style={{ fontWeight: 400, opacity: 0.7 }}>{value}</small>}
      </span>
      <span className="cw-copy-status">
        {copied ? (
          <>
            <Check size={14} /> Copied!
          </>
        ) : (
          <Copy size={14} />
        )}
      </span>
    </button>
  );
}

export function CustomWidget({ widget }: { widget: LayoutWidget }) {
  const cfg = widget.config ?? {};

  switch (widget.type) {
    case "custom_card": {
      const hasLink = isSafeHref(cfg.url);
      return (
        <section className={`cw-wrap cw-card ${styleClasses(widget, "glass")}`}>
          {cfg.imageUrl && isSafeHref(cfg.imageUrl) && (
            <img src={cfg.imageUrl} alt={cfg.title || "Widget image"} className="cw-card-img" />
          )}
          {cfg.title && <h3 className="cw-card-title">{cfg.title}</h3>}
          {cfg.body && <p className="cw-card-body">{cfg.body}</p>}
          {hasLink && (
            <a
              href={cfg.url!}
              target="_blank"
              rel="noopener noreferrer"
              className="bio-pill-link"
              style={{
                justifySelf:
                  widget.style?.align === "left"
                    ? "start"
                    : widget.style?.align === "right"
                      ? "end"
                      : "center",
              }}
            >
              <span>{cfg.buttonLabel || "Open link"}</span>
              <ArrowUpRight size={14} />
            </a>
          )}
        </section>
      );
    }

    case "custom_text": {
      return (
        <div className={`cw-wrap cw-card ${styleClasses(widget, "minimal")}`}>
          {cfg.title && <h3 className="cw-card-title">{cfg.title}</h3>}
          {cfg.body && <p className="cw-card-body">{cfg.body}</p>}
        </div>
      );
    }

    case "custom_link": {
      const href = isSafeHref(cfg.url) ? cfg.url! : "#";
      return (
        <div className="cw-wrap">
          <a
            href={href}
            target={href === "#" ? undefined : "_blank"}
            rel={href === "#" ? undefined : "noopener noreferrer"}
            className={`cw-link-btn ${styleClasses(widget, "tinted")}`}
          >
            <span style={{ display: "grid", gap: 2, textAlign: "left" }}>
              <strong>{cfg.buttonLabel || cfg.title || "Visit link"}</strong>
              {cfg.body && <small style={{ fontWeight: 400, opacity: 0.7 }}>{cfg.body}</small>}
            </span>
            <ArrowUpRight size={16} />
          </a>
        </div>
      );
    }

    case "custom_badge": {
      const dotColor = cfg.badgeColor || "var(--accent)";
      return (
        <div
          className="cw-wrap"
          style={{
            display: "grid",
            justifyItems:
              widget.style?.align === "left"
                ? "start"
                : widget.style?.align === "right"
                  ? "end"
                  : "center",
          }}
        >
          <span className={`cw-badge-chip ${styleClasses(widget, "tinted")}`}>
            <span
              className="cw-badge-dot"
              style={{ background: dotColor, boxShadow: `0 0 10px ${dotColor}` }}
            />
            <span>{cfg.badgeText || cfg.title || "Custom badge"}</span>
          </span>
        </div>
      );
    }

    case "custom_divider": {
      return (
        <div className="cw-divider" role="separator">
          {cfg.dividerLabel ? <span>{cfg.dividerLabel}</span> : null}
        </div>
      );
    }

    case "custom_image": {
      if (!isSafeHref(cfg.imageUrl)) return null;
      const content = (
        <figure className={`cw-wrap cw-image-card ${styleClasses(widget, "glass")}`} style={{ margin: 0 }}>
          <img src={cfg.imageUrl!} alt={cfg.title || "Image widget"} />
          {(cfg.title || cfg.body) && <figcaption>{cfg.title || cfg.body}</figcaption>}
        </figure>
      );
      if (isSafeHref(cfg.url)) {
        return (
          <a href={cfg.url!} target="_blank" rel="noopener noreferrer" className="cw-wrap" style={{ textDecoration: "none" }}>
            {content}
          </a>
        );
      }
      return content;
    }

    case "custom_embed": {
      if (!isSafeHref(cfg.url)) return null;
      return (
        <div className={`cw-wrap cw-embed ${styleClasses(widget, "glass")}`}>
          <iframe
            src={cfg.url!}
            title={cfg.title || "Embedded widget"}
            style={{ height: cfg.height ?? 180 }}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
          />
        </div>
      );
    }

    case "custom_countdown":
      return <CountdownWidget widget={widget} />;

    case "custom_copy":
      return <CopyButtonWidget widget={widget} />;

    case "custom_spotify": {
      const embedUrl = toSpotifyEmbedUrl(cfg.url);
      if (!embedUrl) {
        return (
          <div className={`cw-wrap cw-card ${styleClasses(widget, "glass")}`}>
            <p className="cw-card-body">Paste a Spotify link (`open.spotify.com/...`) in the Inspector.</p>
          </div>
        );
      }
      return (
        <div className={`cw-wrap cw-embed ${styleClasses(widget, "glass")}`} style={{ padding: 6 }}>
          <iframe
            src={embedUrl}
            title={cfg.title || "Spotify embed"}
            style={{ height: cfg.height ?? 152 }}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </div>
      );
    }

    default:
      return null;
  }
}
