"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Check,
  Clock,
  Code2,
  Copy,
  Disc3,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  ImageIcon,
  LayoutGrid,
  Link2,
  MapPin,
  Minus,
  Music2,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  UploadCloud,
  Volume2,
  ArrowLeftRight,
} from "lucide-react";
import { AmbientParticles, type ParticleKind } from "@/components/ambient-particles";
import { CustomWidget } from "@/components/custom-widget";
import { StyledSelect } from "@/components/ui/styled-select";
import { iconForUrl } from "@/components/link-icons";
import { uploadToCloudinary } from "@/lib/upload-client";
import { extractYouTubeId } from "@/lib/youtube";
import {
  DEFAULT_DETAIL_SECTIONS,
  DEFAULT_LAYOUT_CONFIG,
  DEFAULT_LAYOUT_WIDGETS,
  DETAIL_SECTION_META,
  WIDGET_META,
  resolveLayout,
} from "@/lib/profile-features";
import type {
  AudioTrack,
  DetailSectionItem,
  LayoutWidget,
  ProfileExtras,
  WidgetStyle,
  WidgetType,
} from "@/lib/validation";

type ThemeConfig = {
  accent: string;
  background: "aurora" | "grid" | "plain";
  card: "glass" | "solid";
  font: "sans" | "mono";
  glow: number;
  blur: number;
};

type EditorProfile = {
  displayName: string;
  username: string;
  bio: string;
  status: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  musicUrl: string | null;
  trackTitle: string | null;
  trackArtist: string | null;
  socialLinks: { id: string; label: string; url: string }[];
  extras: ProfileExtras;
};

const CUSTOM_PALETTE: { type: WidgetType; icon: typeof LayoutGrid; hint: string }[] = [
  { type: "custom_card", icon: LayoutGrid, hint: "Title, body, image & CTA" },
  { type: "custom_text", icon: Type, hint: "Heading or quote block" },
  { type: "custom_link", icon: Link2, hint: "Glowing button link" },
  { type: "custom_badge", icon: BadgeCheck, hint: "Status chip with dot" },
  { type: "custom_copy", icon: Copy, hint: "One-click copy button" },
  { type: "custom_countdown", icon: Clock, hint: "Live event countdown" },
  { type: "custom_spotify", icon: Disc3, hint: "Spotify track/playlist" },
  { type: "custom_divider", icon: Minus, hint: "Line with optional label" },
  { type: "custom_image", icon: ImageIcon, hint: "Banner, sticker, or GIF" },
  { type: "custom_embed", icon: Code2, hint: "Custom HTTPS iframe" },
];

function makeWidgetId(type: string) {
  return `${type}-${Math.random().toString(36).slice(2, 8)}`;
}

function makeTrackId() {
  return `trk-${Math.random().toString(36).slice(2, 8)}`;
}

function createDefaultWidget(type: WidgetType, zone: "card" | "below"): LayoutWidget {
  const meta = WIDGET_META[type];
  const base: LayoutWidget = {
    id: makeWidgetId(type),
    type,
    zone,
    enabled: true,
    label: meta.label,
    style: {
      variant: type === "custom_text" ? "minimal" : type === "custom_link" || type === "custom_badge" ? "tinted" : "glass",
      align: "center",
      padding: type === "custom_badge" ? "compact" : "normal",
      rounded: type === "custom_badge" ? "full" : "md",
    },
    config: {},
  };

  switch (type) {
    case "custom_card":
      base.config = { title: "Featured", body: "Write something cool here.", buttonLabel: "Learn more" };
      break;
    case "custom_text":
      base.config = { title: "Quote", body: "Stay curious, build cool things." };
      break;
    case "custom_link":
      base.config = { buttonLabel: "My website", body: "Check out my latest work", url: "https://example.com" };
      break;
    case "custom_badge":
      base.config = { badgeText: "Available for collab", badgeColor: "#bb9aff" };
      break;
    case "custom_divider":
      base.config = { dividerLabel: "LINKS" };
      break;
    case "custom_image":
      base.config = { title: "Banner", imageUrl: "" };
      break;
    case "custom_embed":
      base.config = { title: "Embed", url: "", height: 180 };
      break;
    case "custom_countdown":
      base.config = { title: "Countdown", targetDate: "2027-01-01T00:00" };
      break;
    case "custom_copy":
      base.config = { buttonLabel: "Discord Tag", copyValue: "@yourhandle" };
      break;
    case "custom_spotify":
      base.config = { title: "Spotify", url: "", height: 152 };
      break;
  }

  return base;
}

export function LayoutEditor({
  initialProfile,
  theme,
}: {
  initialProfile: EditorProfile;
  theme: ThemeConfig;
}) {
  const resolved = resolveLayout(initialProfile.extras.layout);

  const [activePage, setActivePage] = useState<"main" | "detail">("main");
  const [widgets, setWidgets] = useState<LayoutWidget[]>(resolved.widgets);
  const [detailSections, setDetailSections] = useState<DetailSectionItem[]>(resolved.detailSections);
  const [detailWidth, setDetailWidth] = useState(resolved.detailWidth);
  const [detailDragId, setDetailDragId] = useState<string | null>(null);
  const [location, setLocation] = useState(resolved.location ?? "");
  const [showVolumeButton, setShowVolumeButton] = useState(resolved.showVolumeButton);
  const [showVinylDisc, setShowVinylDisc] = useState(resolved.showVinylDisc);
  const [cardWidth, setCardWidth] = useState(resolved.cardWidth);
  const [cardTint, setCardTint] = useState(resolved.cardTint ?? "#5b1fa6");
  const [cardOpacity, setCardOpacity] = useState(resolved.cardOpacity);
  const [backgroundVideoUrl, setBackgroundVideoUrl] = useState(resolved.backgroundVideoUrl ?? "");
  const [particles, setParticles] = useState<ParticleKind>(resolved.particles);
  const [avatarFrame, setAvatarFrame] = useState<"none" | "glow" | "pulse" | "rainbow" | "neon-ring">(resolved.avatarFrame);
  const [nameEffect, setNameEffect] = useState<"glow" | "shimmer" | "rainbow" | "typewriter">(resolved.nameEffect);
  const [enterText, setEnterText] = useState(resolved.enterText);

  const [past, setPast] = useState<LayoutWidget[][]>([]);
  const [future, setFuture] = useState<LayoutWidget[][]>([]);

  const [tracks, setTracks] = useState<AudioTrack[]>(() => {
    const existing = initialProfile.extras.tracks ?? [];
    if (existing.length > 0) return existing;
    if (initialProfile.musicUrl) {
      return [
        {
          id: "primary-track",
          url: initialProfile.musicUrl,
          title: initialProfile.trackTitle,
          artist: initialProfile.trackArtist,
          coverUrl: null,
        },
      ];
    }
    return [];
  });

  const [selectedId, setSelectedId] = useState<string | null>(resolved.widgets[0]?.id ?? null);
  const [leftTab, setLeftTab] = useState<"widgets" | "audio" | "style">("widgets");
  const [resizingCard, setResizingCard] = useState(false);
  const [previewHeight, setPreviewHeight] = useState(640);
  const [dragState, setDragState] = useState<{ kind: "existing"; id: string } | { kind: "new"; type: WidgetType } | null>(null);
  const [dropZoneHover, setDropZoneHover] = useState<"card" | "below" | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);

  const [newTrack, setNewTrack] = useState({ title: "", artist: "", url: "", coverUrl: "" });
  const [expandedTrackId, setExpandedTrackId] = useState<string | null>(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const audioFileRef = useRef<HTMLInputElement>(null);

  async function handleUploadAudioFile(file: File) {
    if (file.size > 30 * 1024 * 1024) {
      setFeedback({ text: "Audio file is too large (max 30MB).", error: true });
      return;
    }
    setUploadingAudio(true);
    setFeedback(null);
    try {
      const result = await uploadToCloudinary(file, "audio");
      const rawName = file.name.replace(/\.[^/.]+$/, "");
      const [artist, title] = rawName.includes(" - ") ? rawName.split(" - ") : [null, rawName];
      setTracks((prev) => [
        ...prev,
        {
          id: makeTrackId(),
          url: result.url,
          title: title?.trim() || null,
          artist: artist?.trim() || null,
          coverUrl: null,
        },
      ]);
      setFeedback({ text: "Audio uploaded and added to playlist! Click Save layout to publish.", error: false });
    } catch (err) {
      setFeedback({
        text: err instanceof Error ? err.message : "Could not upload audio file.",
        error: true,
      });
    } finally {
      setUploadingAudio(false);
      if (audioFileRef.current) audioFileRef.current.value = "";
    }
  }

  const selected = widgets.find((w) => w.id === selectedId) ?? null;
  const cardWidgets = widgets.filter((w) => w.zone === "card");
  const belowWidgets = widgets.filter((w) => w.zone === "below");

  function commitWidgets(updater: (prev: LayoutWidget[]) => LayoutWidget[]) {
    setWidgets((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      setPast((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return next;
    });
    markDirty();
  }

  function undo() {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [widgets, ...f.slice(0, 24)]);
      setWidgets(previous);
      markDirty();
      return prevPast.slice(0, -1);
    });
  }

  function redo() {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-24), widgets]);
      setWidgets(next);
      markDirty();
      return prevFuture.slice(1);
    });
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [widgets]);

  function markDirty() {
    setFeedback(null);
  }

  function addWidget(type: WidgetType, zone?: "card" | "below", beforeId?: string) {
    const targetZone = zone ?? WIDGET_META[type].defaultZone;
    const item = createDefaultWidget(type, targetZone);
    commitWidgets((prev) => {
      if (!beforeId) return [...prev, item];
      const idx = prev.findIndex((w) => w.id === beforeId);
      if (idx === -1) return [...prev, item];
      const next = [...prev];
      next.splice(idx, 0, item);
      return next;
    });
    setSelectedId(item.id);
  }

  function updateWidget(id: string, patch: Partial<LayoutWidget>) {
    commitWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  }

  function updateWidgetStyle<K extends keyof WidgetStyle>(id: string, key: K, value: WidgetStyle[K]) {
    commitWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, style: { ...(w.style ?? {}), [key]: value } } : w)),
    );
  }

  function updateWidgetConfig(id: string, key: string, value: string | number | null) {
    commitWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, config: { ...(w.config ?? {}), [key]: value } } : w)),
    );
  }

  function duplicateWidget(widget: LayoutWidget) {
    const copy: LayoutWidget = {
      ...widget,
      id: makeWidgetId(widget.type),
      label: `${widget.label || WIDGET_META[widget.type].label} copy`,
      style: widget.style ? { ...widget.style } : undefined,
      config: widget.config ? { ...widget.config } : undefined,
    };
    setWidgets((prev) => {
      const idx = prev.findIndex((w) => w.id === widget.id);
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setSelectedId(copy.id);
    markDirty();
  }

  function deleteWidget(id: string) {
    commitWidgets((prev) => prev.filter((w) => w.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

  function moveWithinZone(id: string, direction: -1 | 1) {
    setWidgets((prev) => {
      const current = prev.find((w) => w.id === id);
      if (!current) return prev;
      const zoneItems = prev.filter((w) => w.zone === current.zone);
      const otherItems = prev.filter((w) => w.zone !== current.zone);
      const idx = zoneItems.findIndex((w) => w.id === id);
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= zoneItems.length) return prev;
      const reordered = [...zoneItems];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(targetIdx, 0, moved);
      return current.zone === "card" ? [...reordered, ...otherItems] : [...otherItems, ...reordered];
    });
    markDirty();
  }

  function moveExistingToZone(draggedId: string, targetZone: "card" | "below", beforeId?: string) {
    setWidgets((prev) => {
      const dragged = prev.find((w) => w.id === draggedId);
      if (!dragged) return prev;
      if (beforeId === draggedId) return prev;

      const withoutDragged = prev.filter((w) => w.id !== draggedId);
      const updated: LayoutWidget = { ...dragged, zone: targetZone };

      if (!beforeId) {
        return [...withoutDragged, updated];
      }
      const targetIdx = withoutDragged.findIndex((w) => w.id === beforeId);
      if (targetIdx === -1) return [...withoutDragged, updated];
      const next = [...withoutDragged];
      next.splice(targetIdx, 0, updated);
      return next;
    });
    setSelectedId(draggedId);
    markDirty();
  }

  function onDragStartExisting(event: DragEvent, id: string) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
    setDragState({ kind: "existing", id });
  }

  function onDragStartNew(event: DragEvent, type: WidgetType) {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("text/plain", `new:${type}`);
    setDragState({ kind: "new", type });
  }

  function onDropOnZone(event: DragEvent, zone: "card" | "below") {
    event.preventDefault();
    event.stopPropagation();
    if (!dragState) return;
    if (dragState.kind === "new") {
      addWidget(dragState.type, zone, dropTargetId ?? undefined);
    } else {
      moveExistingToZone(dragState.id, zone, dropTargetId ?? undefined);
    }
    setDragState(null);
    setDropZoneHover(null);
    setDropTargetId(null);
  }

  function addTrack() {
    const trimmedUrl = newTrack.url.trim();
    if (!trimmedUrl) {
      setFeedback({ text: "Please enter an audio or YouTube HTTPS URL.", error: true });
      return;
    }
    setTracks((prev) => [
      ...prev,
      {
        id: makeTrackId(),
        url: trimmedUrl,
        title: newTrack.title.trim() || null,
        artist: newTrack.artist.trim() || null,
        coverUrl: newTrack.coverUrl.trim() || null,
      },
    ]);
    setNewTrack({ title: "", artist: "", url: "", coverUrl: "" });
    markDirty();
  }

  function resetLayout() {
    if (!window.confirm("Reset the layout to the default guns.lol-style arrangement?")) return;
    setWidgets(DEFAULT_LAYOUT_WIDGETS.map((w) => ({ ...w })));
    setShowVolumeButton(DEFAULT_LAYOUT_CONFIG.showVolumeButton);
    setShowVinylDisc(DEFAULT_LAYOUT_CONFIG.showVinylDisc);
    setCardWidth(DEFAULT_LAYOUT_CONFIG.cardWidth);
    setCardOpacity(DEFAULT_LAYOUT_CONFIG.cardOpacity);
    setSelectedId(DEFAULT_LAYOUT_WIDGETS[0].id);
    markDirty();
  }

  async function save() {
    setBusy(true);
    setFeedback(null);
    try {
      const cleanedTracks = tracks
        .filter((t) => t.url.trim())
        .map((t) => ({
          id: t.id,
          url: t.url.trim(),
          title: t.title?.trim() || null,
          artist: t.artist?.trim() || null,
          coverUrl: t.coverUrl?.trim() || null,
        }));

      const firstTrack = cleanedTracks[0] ?? null;

      const response = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(firstTrack
            ? {
                musicUrl: firstTrack.url,
                trackTitle: firstTrack.title,
                trackArtist: firstTrack.artist,
              }
            : {}),
          extras: {
            ...initialProfile.extras,
            tracks: cleanedTracks,
            layout: {
              widgets,
              detailSections,
              detailWidth,
              location: location.trim() || null,
              showVolumeButton,
              showVinylDisc,
              cardWidth,
              cardTint: cardTint || null,
              cardOpacity,
              backgroundVideoUrl: backgroundVideoUrl.trim() || null,
              particles,
              avatarFrame,
              nameEffect,
              enterText: enterText.trim() || "click to enter",
            },
          },
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save layout.");
      setFeedback({ text: "Layout & audio playlist saved!", error: false });
    } catch (err) {
      setFeedback({
        text: err instanceof Error ? err.message : "Could not save layout.",
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  const missingBuiltIns = (Object.keys(WIDGET_META) as WidgetType[]).filter(
    (type) => !WIDGET_META[type].custom && !widgets.some((w) => w.type === type),
  );

  function renderCanvasZone(zone: "card" | "below", title: string, subtitle: string, items: LayoutWidget[]) {
    const isHovered = dropZoneHover === zone;
    return (
      <section
        className={`rounded-2xl border-2 border-dashed p-4 transition-colors ${
          isHovered
            ? "border-[var(--accent)] bg-[var(--accent)]/10"
            : "border-slate-300/70 bg-white/40 dark:border-white/15 dark:bg-white/[0.02]"
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setDropZoneHover(zone);
        }}
        onDragLeave={() => setDropZoneHover((prev) => (prev === zone ? null : prev))}
        onDrop={(event) => onDropOnZone(event, zone)}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="text-xs opacity-65">{subtitle}</p>
          </div>
          <span className="rounded-full border border-current/15 px-2.5 py-0.5 text-[11px] font-mono opacity-75">
            {items.length} widgets
          </span>
        </div>

        <div className="grid gap-2">
          {items.length === 0 && (
            <div className="rounded-xl border border-dashed border-current/15 px-4 py-6 text-center text-xs opacity-60">
              Drag widgets here or click a widget in the left panel
            </div>
          )}

          {items.map((widget, idx) => {
            const meta = WIDGET_META[widget.type];
            const isSelected = selectedId === widget.id;
            const isDropBefore = dropTargetId === widget.id;
            return (
              <div
                key={widget.id}
                draggable
                onDragStart={(e) => onDragStartExisting(e, widget.id)}
                onDragEnd={() => {
                  setDragState(null);
                  setDropZoneHover(null);
                  setDropTargetId(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setDropZoneHover(zone);
                  setDropTargetId(widget.id);
                }}
                onDrop={(e) => onDropOnZone(e, zone)}
                onClick={() => {
                  setSelectedId(widget.id);
                }}
                className={`group flex cursor-grab items-center gap-2 rounded-xl border px-3 py-2.5 transition-all active:cursor-grabbing ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent)]/12 ring-1 ring-[var(--accent)]/40"
                    : "border-slate-200/80 bg-white/75 hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/25"
                } ${!widget.enabled ? "opacity-55" : ""} ${isDropBefore ? "ring-2 ring-[var(--accent)]" : ""}`}
              >
                <GripVertical size={15} className="shrink-0 opacity-45" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-xs font-semibold">
                      {widget.label || meta.label}
                    </span>
                    {meta.custom && (
                      <span className="rounded bg-[var(--accent)]/20 px-1.5 py-0.5 text-[10px] font-mono text-[var(--accent)]">
                        custom
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] opacity-60">{meta.description}</p>
                </div>

                <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="rounded-md p-1 opacity-65 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
                    title="Move up"
                    disabled={idx === 0}
                    onClick={() => moveWithinZone(widget.id, -1)}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="rounded-md p-1 opacity-65 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
                    title="Move down"
                    disabled={idx === items.length - 1}
                    onClick={() => moveWithinZone(widget.id, 1)}
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="rounded-md p-1 opacity-65 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
                    title={zone === "card" ? "Move below card" : "Move inside card"}
                    onClick={() =>
                      updateWidget(widget.id, { zone: zone === "card" ? "below" : "card" })
                    }
                  >
                    <ArrowLeftRight size={13} />
                  </button>
                  <button
                    type="button"
                    className="rounded-md p-1 opacity-65 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
                    title={widget.enabled ? "Hide widget" : "Show widget"}
                    onClick={() => updateWidget(widget.id, { enabled: !widget.enabled })}
                  >
                    {widget.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                  {meta.custom && (
                    <button
                      type="button"
                      className="rounded-md p-1 opacity-65 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
                      title="Duplicate widget"
                      onClick={() => duplicateWidget(widget)}
                    >
                      <Copy size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="rounded-md p-1 text-red-400 opacity-75 hover:bg-red-500/15 hover:opacity-100"
                    title={meta.custom ? "Delete widget" : "Remove module (restore anytime from Widgets tab)"}
                    aria-label={meta.custom ? "Delete widget" : "Remove module"}
                    onClick={() => deleteWidget(widget.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  function startCardResize(event: React.MouseEvent, side: "left" | "right") {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = cardWidth;
    setResizingCard(true);

    function onMove(moveEvent: MouseEvent) {
      const delta = moveEvent.clientX - startX;
      // Card is centered, so dragging one side moves both edges symmetrically
      const signedDelta = side === "right" ? delta * 2 : -delta * 2;
      const next = Math.max(320, Math.min(1200, Math.round(startWidth + signedDelta)));
      setCardWidth(next);
      markDirty();
    }

    function onUp() {
      setResizingCard(false);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function startPreviewHeightResize(event: React.MouseEvent) {
    event.preventDefault();
    const startY = event.clientY;
    const startHeight = previewHeight;

    function onMove(moveEvent: MouseEvent) {
      const next = Math.max(380, Math.min(1200, Math.round(startHeight + (moveEvent.clientY - startY))));
      setPreviewHeight(next);
    }

    function onUp() {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  const previewTrack = tracks[0] ?? null;
  const previewYtId = previewTrack ? extractYouTubeId(previewTrack.url) : null;
  const previewCover =
    previewTrack?.coverUrl ||
    (previewYtId ? `https://i.ytimg.com/vi/${previewYtId}/hqdefault.jpg` : null);

  function moveDetailSection(id: string, direction: -1 | 1) {
    setDetailSections((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      const target = idx + direction;
      if (idx === -1 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
    markDirty();
  }

  function reorderDetailSection(draggedId: string, beforeId: string) {
    if (draggedId === beforeId) return;
    setDetailSections((prev) => {
      const dragged = prev.find((s) => s.id === draggedId);
      if (!dragged) return prev;
      const without = prev.filter((s) => s.id !== draggedId);
      const idx = without.findIndex((s) => s.id === beforeId);
      if (idx === -1) return [...without, dragged];
      without.splice(idx, 0, dragged);
      return without;
    });
    markDirty();
  }

  const missingDetailSections = DEFAULT_DETAIL_SECTIONS.filter(
    (def) => !detailSections.some((s) => s.type === def.type),
  );

  return (
    <div className="content-stack">
      {/* PAGE SWITCHER: Main Page vs Detail Page */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-2">
        <div className="inline-flex rounded-xl bg-black/25 p-1">
          <button
            type="button"
            onClick={() => setActivePage("main")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
              activePage === "main"
                ? "bg-[var(--accent)] text-[#0f0b1d] shadow-[0_0_18px_-6px_var(--accent)]"
                : "text-white/70 hover:text-white"
            }`}
          >
            <LayoutGrid size={14} /> Main Page ( / )
          </button>
          <button
            type="button"
            onClick={() => setActivePage("detail")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
              activePage === "detail"
                ? "bg-[var(--accent)] text-[#0f0b1d] shadow-[0_0_18px_-6px_var(--accent)]"
                : "text-white/70 hover:text-white"
            }`}
          >
            <Sliders size={14} /> Detail Page ( /about-introduction )
          </button>
        </div>

        <Link
          href={activePage === "main" ? "/" : "/about-introduction"}
          target="_blank"
          className="button button-secondary button-small"
        >
          <ExternalLink size={14} /> Open {activePage === "main" ? "Main Page" : "Detail Page"}
        </Link>
      </div>

      {activePage === "detail" ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* Detail page section drag-and-drop list */}
          <section className="surface-card flex flex-col gap-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Detail Page Sections</h3>
                <p className="text-xs opacity-60">
                  Drag to reorder, toggle visibility, or remove sections on <code>/about-introduction</code>.
                </p>
              </div>
              <span className="rounded-full border border-white/15 px-2.5 py-0.5 font-mono text-[11px] opacity-75">
                {detailSections.filter((s) => s.enabled).length} visible
              </span>
            </div>

            <label className="range-field">
              <span>
                <strong>Detail page width</strong>
                <em>{detailWidth}px</em>
              </span>
              <input
                type="range"
                min={420}
                max={1200}
                step={10}
                value={detailWidth}
                onChange={(e) => {
                  setDetailWidth(Number(e.target.value));
                  markDirty();
                }}
              />
            </label>

            <div className="grid gap-2">
              {detailSections.map((sec, idx) => {
                const meta = DETAIL_SECTION_META[sec.type];
                return (
                  <div
                    key={sec.id}
                    draggable
                    onDragStart={() => setDetailDragId(sec.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (detailDragId) reorderDetailSection(detailDragId, sec.id);
                      setDetailDragId(null);
                    }}
                    className={`flex cursor-grab items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-all active:cursor-grabbing ${
                      sec.enabled
                        ? "border-white/10 bg-white/[0.04] hover:border-white/25"
                        : "border-white/10 bg-white/[0.02] opacity-50"
                    }`}
                  >
                    <GripVertical size={15} className="shrink-0 opacity-45" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{sec.label || meta.label}</div>
                      <p className="truncate text-[11px] opacity-60">{meta.description}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        className="rounded-md p-1 opacity-65 hover:bg-white/10 hover:opacity-100"
                        disabled={idx === 0}
                        onClick={() => moveDetailSection(sec.id, -1)}
                        title="Move up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="rounded-md p-1 opacity-65 hover:bg-white/10 hover:opacity-100"
                        disabled={idx === detailSections.length - 1}
                        onClick={() => moveDetailSection(sec.id, 1)}
                        title="Move down"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="rounded-md p-1 opacity-65 hover:bg-white/10 hover:opacity-100"
                        onClick={() => {
                          setDetailSections((prev) =>
                            prev.map((s) => (s.id === sec.id ? { ...s, enabled: !s.enabled } : s)),
                          );
                          markDirty();
                        }}
                        title={sec.enabled ? "Hide section" : "Show section"}
                      >
                        {sec.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>
                      <button
                        type="button"
                        className="rounded-md p-1 text-red-400 opacity-75 hover:bg-red-500/15 hover:opacity-100"
                        onClick={() => {
                          setDetailSections((prev) => prev.filter((s) => s.id !== sec.id));
                          markDirty();
                        }}
                        title="Remove section"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {missingDetailSections.length > 0 && (
              <div className="grid gap-2 border-t border-white/10 pt-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider opacity-65">
                  Restore removed sections
                </h4>
                <div className="flex flex-wrap gap-2">
                  {missingDetailSections.map((def) => (
                    <button
                      key={def.id}
                      type="button"
                      className="button button-secondary button-small"
                      onClick={() => {
                        setDetailSections((prev) => [...prev, { ...def, enabled: true }]);
                        markDirty();
                      }}
                    >
                      <Plus size={13} /> {def.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              className="button button-quiet button-small self-start"
              onClick={() => {
                setDetailSections(DEFAULT_DETAIL_SECTIONS.map((s) => ({ ...s })));
                setDetailWidth(DEFAULT_LAYOUT_CONFIG.detailWidth);
                markDirty();
              }}
            >
              <RotateCcw size={13} /> Reset detail page order
            </button>
          </section>

          {/* Detail page live preview */}
          <section className="surface-card relative z-0 isolate flex flex-col gap-3 overflow-hidden p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Detail Page Preview</h3>
                <p className="text-xs opacity-60">Live layout of <code>/about-introduction</code></p>
              </div>
              <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-[11px]">
                {detailWidth}px
              </span>
            </div>

            <div
              className={`relative min-h-[520px] overflow-auto rounded-2xl border border-white/10 p-5 text-white scene ${theme.background}`}
              style={
                {
                  "--accent": theme.accent,
                  "--glow": theme.glow / 100,
                  "--blur": `${theme.blur}px`,
                  "--card-tint": cardTint,
                  "--card-opacity": String(cardOpacity),
                } as React.CSSProperties
              }
            >
              <AmbientParticles kind={particles} accent={theme.accent} contained />
              <div className="relative z-10 mx-auto grid gap-3" style={{ maxWidth: detailWidth }}>
                <div className="text-xs opacity-60">← Back to profile</div>
                {detailSections
                  .filter((s) => s.enabled)
                  .map((s) => (
                    <div
                      key={s.id}
                      className={
                        s.type === "hero"
                          ? "flex items-center gap-3 p-1"
                          : "bio-panel flex items-center justify-between gap-2"
                      }
                    >
                      {s.type === "hero" ? (
                        <>
                          <div className="bio-avatar is-small" style={{ width: 52, height: 52, fontSize: 20 }}>
                            {initialProfile.avatarUrl ? (
                              <img src={initialProfile.avatarUrl} alt="" />
                            ) : (
                              initialProfile.displayName.slice(0, 1).toUpperCase()
                            )}
                          </div>
                          <div>
                            <div className="bio-kicker">More about</div>
                            <div className="bio-name" style={{ fontSize: 20 }}>
                              {initialProfile.displayName}
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-semibold uppercase tracking-wider text-white/85">
                            {s.label || DETAIL_SECTION_META[s.type].label}
                          </span>
                          <span className="text-[11px] opacity-55">
                            {DETAIL_SECTION_META[s.type].description}
                          </span>
                        </>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          </section>
        </div>
      ) : (
      <>
      <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)_350px]">
        {/* LEFT PANEL: Widget Palette / Audio Playlist / Page Style */}
        <aside className="surface-card flex min-w-0 flex-col gap-3 overflow-hidden p-4">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5">
            {[
              { id: "widgets", label: "Widgets", icon: Plus },
              { id: "audio", label: "Audio", icon: Music2 },
              { id: "style", label: "Style", icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeftTab(tab.id as typeof leftTab)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors ${
                    leftTab === tab.id
                      ? "bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white"
                      : "opacity-65 hover:opacity-100"
                  }`}
                >
                  <Icon size={13} /> {tab.label}
                </button>
              );
            })}
          </div>

          {leftTab === "widgets" && (
            <div className="grid gap-3">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider opacity-65">
                  Create custom widget
                </h3>
                <p className="mt-0.5 text-[11px] opacity-55">
                  Drag onto the canvas or click to add.
                </p>
              </div>
              <div className="grid gap-2">
                {CUSTOM_PALETTE.map((entry) => {
                  const Icon = entry.icon;
                  const meta = WIDGET_META[entry.type];
                  return (
                    <button
                      key={entry.type}
                      type="button"
                      draggable
                      onDragStart={(e) => onDragStartNew(e, entry.type)}
                      onDragEnd={() => {
                        setDragState(null);
                        setDropZoneHover(null);
                        setDropTargetId(null);
                      }}
                      onClick={() => addWidget(entry.type)}
                      className="flex cursor-grab items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white/60 p-2.5 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)]/10 active:cursor-grabbing dark:border-white/10 dark:bg-white/[0.03]"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent)]/15 text-[var(--accent)]">
                        <Icon size={15} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <strong className="block text-xs font-semibold">{meta.label}</strong>
                        <small className="block truncate text-[11px] opacity-60">{entry.hint}</small>
                      </span>
                      <Plus size={14} className="opacity-55" />
                    </button>
                  );
                })}
              </div>

              {missingBuiltIns.length > 0 && (
                <div className="mt-2 grid gap-2 border-t border-current/10 pt-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider opacity-65">
                    Restore built-in modules
                  </h4>
                  {missingBuiltIns.map((type) => (
                    <button
                      key={type}
                      type="button"
                      className="button button-secondary button-small justify-start"
                      onClick={() => addWidget(type)}
                    >
                      <Plus size={13} /> {WIDGET_META[type].label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {leftTab === "audio" && (
            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-white/80">
                    Audio Playlist
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-snug opacity-55">
                    Add MP3/WAV/OGG or YouTube links.
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] opacity-75">
                  {tracks.length} {tracks.length === 1 ? "track" : "tracks"}
                </span>
              </div>

              <div className="flex min-w-0 flex-col gap-2">
                {tracks.length === 0 && (
                  <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-3 py-5 text-center text-xs opacity-60">
                    No tracks yet. Add a song below!
                  </div>
                )}
                {tracks.map((track, idx) => {
                  const ytId = extractYouTubeId(track.url);
                  const thumb =
                    track.coverUrl ||
                    (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null);
                  const isOpen = expandedTrackId === track.id;

                  return (
                    <div
                      key={track.id}
                      className={`min-w-0 overflow-hidden rounded-xl border transition-colors ${
                        isOpen
                          ? "border-[var(--accent)]/60 bg-[var(--accent)]/[0.07]"
                          : "border-white/10 bg-white/[0.03] hover:border-white/20"
                      }`}
                    >
                      {/* Compact track row */}
                      <div className="flex min-w-0 items-center gap-2.5 p-2">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-black/40">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt=""
                              className={`h-full w-full object-cover ${ytId && !track.coverUrl ? "scale-[1.85]" : ""}`}
                            />
                          ) : (
                            <span className="grid h-full w-full place-items-center text-[var(--accent)]">
                              <Music2 size={15} />
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedTrackId(isOpen ? null : track.id)}
                          className="min-w-0 flex-1 border-0 bg-transparent p-0 text-left"
                        >
                          <div className="truncate text-xs font-semibold">
                            {track.title || "Untitled track"}
                          </div>
                          <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-[11px] opacity-60">
                              {track.artist || "Unknown artist"}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1 py-px font-mono text-[9px] uppercase ${
                                ytId
                                  ? "bg-red-500/20 text-red-300"
                                  : "bg-[var(--accent)]/20 text-[var(--accent)]"
                              }`}
                            >
                              {ytId ? "YT" : "Audio"}
                            </span>
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            className="rounded-md p-1 opacity-60 hover:bg-white/10 hover:opacity-100 disabled:opacity-20"
                            aria-label="Move track up"
                            disabled={idx === 0}
                            onClick={() => {
                              setTracks((prev) => {
                                const next = [...prev];
                                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                return next;
                              });
                              markDirty();
                            }}
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            className="rounded-md p-1 opacity-60 hover:bg-white/10 hover:opacity-100 disabled:opacity-20"
                            aria-label="Move track down"
                            disabled={idx === tracks.length - 1}
                            onClick={() => {
                              setTracks((prev) => {
                                const next = [...prev];
                                [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                return next;
                              });
                              markDirty();
                            }}
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            className="rounded-md p-1 opacity-60 hover:bg-white/10 hover:opacity-100"
                            aria-label="Edit track"
                            title="Edit track"
                            onClick={() => setExpandedTrackId(isOpen ? null : track.id)}
                          >
                            <Sliders size={12} />
                          </button>
                          <button
                            type="button"
                            className="rounded-md p-1 text-red-400 opacity-75 hover:bg-red-500/15 hover:opacity-100"
                            aria-label="Remove track"
                            onClick={() => {
                              setTracks((prev) => prev.filter((t) => t.id !== track.id));
                              if (expandedTrackId === track.id) setExpandedTrackId(null);
                              markDirty();
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      {/* Expandable edit drawer */}
                      {isOpen && (
                        <div className="flex min-w-0 flex-col gap-2 border-t border-white/10 bg-black/20 p-2.5">
                          <label className="flex min-w-0 flex-col gap-1">
                            <span className="text-[10px] font-medium uppercase tracking-wider opacity-55">
                              Title
                            </span>
                            <input
                              className="input w-full min-w-0 text-xs"
                              style={{ padding: "7px 10px", boxSizing: "border-box" }}
                              value={track.title ?? ""}
                              placeholder="Track title"
                              onChange={(e) => {
                                const val = e.target.value;
                                setTracks((prev) =>
                                  prev.map((t) => (t.id === track.id ? { ...t, title: val } : t)),
                                );
                                markDirty();
                              }}
                            />
                          </label>
                          <label className="flex min-w-0 flex-col gap-1">
                            <span className="text-[10px] font-medium uppercase tracking-wider opacity-55">
                              Artist
                            </span>
                            <input
                              className="input w-full min-w-0 text-xs"
                              style={{ padding: "7px 10px", boxSizing: "border-box" }}
                              value={track.artist ?? ""}
                              placeholder="Artist"
                              onChange={(e) => {
                                const val = e.target.value;
                                setTracks((prev) =>
                                  prev.map((t) => (t.id === track.id ? { ...t, artist: val } : t)),
                                );
                                markDirty();
                              }}
                            />
                          </label>
                          <label className="flex min-w-0 flex-col gap-1">
                            <span className="text-[10px] font-medium uppercase tracking-wider opacity-55">
                              Audio / YouTube URL
                            </span>
                            <input
                              className="input w-full min-w-0 text-xs"
                              style={{ padding: "7px 10px", boxSizing: "border-box" }}
                              value={track.url}
                              placeholder="https://..."
                              onChange={(e) => {
                                const val = e.target.value;
                                setTracks((prev) =>
                                  prev.map((t) => (t.id === track.id ? { ...t, url: val } : t)),
                                );
                                markDirty();
                              }}
                            />
                          </label>
                          <label className="flex min-w-0 flex-col gap-1">
                            <span className="text-[10px] font-medium uppercase tracking-wider opacity-55">
                              Cover Art URL (optional)
                            </span>
                            <input
                              className="input w-full min-w-0 text-xs"
                              style={{ padding: "7px 10px", boxSizing: "border-box" }}
                              value={track.coverUrl ?? ""}
                              placeholder="https://.../cover.jpg"
                              onChange={(e) => {
                                const val = e.target.value;
                                setTracks((prev) =>
                                  prev.map((t) =>
                                    t.id === track.id ? { ...t, coverUrl: val } : t,
                                  ),
                                );
                                markDirty();
                              }}
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add new track card */}
              <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.025] p-3">
                <h4 className="text-xs font-semibold">Add song to playlist</h4>
                <input
                  className="input w-full min-w-0 text-xs"
                  style={{ padding: "8px 10px", boxSizing: "border-box" }}
                  placeholder="Audio or YouTube HTTPS URL *"
                  value={newTrack.url}
                  onChange={(e) => setNewTrack((p) => ({ ...p, url: e.target.value }))}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="input w-full min-w-0 text-xs"
                    style={{ padding: "8px 10px", boxSizing: "border-box" }}
                    placeholder="Title"
                    value={newTrack.title}
                    onChange={(e) => setNewTrack((p) => ({ ...p, title: e.target.value }))}
                  />
                  <input
                    className="input w-full min-w-0 text-xs"
                    style={{ padding: "8px 10px", boxSizing: "border-box" }}
                    placeholder="Artist"
                    value={newTrack.artist}
                    onChange={(e) => setNewTrack((p) => ({ ...p, artist: e.target.value }))}
                  />
                </div>
                <input
                  className="input w-full min-w-0 text-xs"
                  style={{ padding: "8px 10px", boxSizing: "border-box" }}
                  placeholder="Cover image URL (optional)"
                  value={newTrack.coverUrl}
                  onChange={(e) => setNewTrack((p) => ({ ...p, coverUrl: e.target.value }))}
                />
                <button
                  type="button"
                  className="button button-primary button-small w-full justify-center"
                  onClick={addTrack}
                >
                  <Plus size={14} /> Add track
                </button>
                <input
                  ref={audioFileRef}
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/x-m4a,audio/aac,audio/flac"
                  className="hidden"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleUploadAudioFile(file);
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingAudio}
                  className="button button-secondary button-small w-full justify-center"
                  onClick={() => audioFileRef.current?.click()}
                >
                  <UploadCloud size={14} /> {uploadingAudio ? "Uploading audio..." : "Upload MP3 / WAV file"}
                </button>
              </div>
            </div>
          )}

          {leftTab === "style" && (
            <div className="grid gap-3">
              <label className="form-field">
                <span>Location pin text</span>
                <input
                  className="input text-xs"
                  maxLength={60}
                  placeholder="e.g. iykyk"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    markDirty();
                  }}
                />
              </label>

              <label className="range-field">
                <span>
                  <strong>Card width</strong>
                  <em>{cardWidth}px</em>
                </span>
                <input
                  type="range"
                  min={320}
                  max={1200}
                  step={10}
                  value={cardWidth}
                  onChange={(e) => {
                    setCardWidth(Number(e.target.value));
                    markDirty();
                  }}
                />
              </label>

              <label className="range-field">
                <span>
                  <strong>Glass opacity</strong>
                  <em>{cardOpacity}%</em>
                </span>
                <input
                  type="range"
                  min={10}
                  max={95}
                  value={cardOpacity}
                  onChange={(e) => {
                    setCardOpacity(Number(e.target.value));
                    markDirty();
                  }}
                />
              </label>

              <label className="form-field">
                <span>Glass tint color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={cardTint}
                    onChange={(e) => {
                      setCardTint(e.target.value);
                      markDirty();
                    }}
                    className="h-9 w-12 cursor-pointer rounded border border-current/20 bg-transparent"
                  />
                  <span className="font-mono text-xs opacity-75">{cardTint}</span>
                </div>
              </label>

              <label className="flex items-center justify-between gap-2 rounded-xl border border-current/10 p-2.5 text-xs">
                <span className="flex items-center gap-2 font-medium">
                  <Volume2 size={14} /> Top-left mute button
                </span>
                <input
                  type="checkbox"
                  checked={showVolumeButton}
                  onChange={(e) => {
                    setShowVolumeButton(e.target.checked);
                    markDirty();
                  }}
                />
              </label>

              <label className="flex items-center justify-between gap-2 rounded-xl border border-current/10 p-2.5 text-xs">
                <span className="flex items-center gap-2 font-medium">
                  <Disc3 size={14} /> Spinning vinyl disc
                </span>
                <input
                  type="checkbox"
                  checked={showVinylDisc}
                  onChange={(e) => {
                    setShowVinylDisc(e.target.checked);
                    markDirty();
                  }}
                />
              </label>

              <div className="mt-2 grid gap-2.5 border-t border-current/10 pt-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider opacity-65">
                  Effects & Atmosphere
                </h4>

                <label className="form-field">
                  <span>Background video URL (.mp4 / .webm)</span>
                  <input
                    className="input text-xs"
                    placeholder="https://.../bg.mp4"
                    value={backgroundVideoUrl}
                    onChange={(e) => {
                      setBackgroundVideoUrl(e.target.value);
                      markDirty();
                    }}
                  />
                </label>

                <div className="form-field">
                  <span>Ambient particles</span>
                  <StyledSelect
                    value={particles}
                    onChange={(val) => {
                      setParticles(val);
                      markDirty();
                    }}
                    options={[
                      { value: "none", label: "None" },
                      { value: "stars", label: "Twinkling stars" },
                      { value: "snow", label: "Snow" },
                      { value: "rain", label: "Rain" },
                      { value: "dust", label: "Floating dust" },
                    ]}
                  />
                </div>

                <div className="form-field">
                  <span>Avatar frame</span>
                  <StyledSelect
                    value={avatarFrame}
                    onChange={(val) => {
                      setAvatarFrame(val);
                      markDirty();
                    }}
                    options={[
                      { value: "glow", label: "Soft glow" },
                      { value: "pulse", label: "Pulsing glow" },
                      { value: "neon-ring", label: "Neon ring" },
                      { value: "rainbow", label: "Rainbow ring" },
                      { value: "none", label: "None" },
                    ]}
                  />
                </div>

                <div className="form-field">
                  <span>Username effect</span>
                  <StyledSelect
                    value={nameEffect}
                    onChange={(val) => {
                      setNameEffect(val);
                      markDirty();
                    }}
                    options={[
                      { value: "glow", label: "Neon glow" },
                      { value: "shimmer", label: "Shimmer gradient" },
                      { value: "rainbow", label: "Rainbow flow" },
                      { value: "typewriter", label: "Typewriter caret" },
                    ]}
                  />
                </div>

                <label className="form-field">
                  <span>Enter screen text</span>
                  <input
                    className="input text-xs"
                    maxLength={40}
                    placeholder="click to enter"
                    value={enterText}
                    onChange={(e) => {
                      setEnterText(e.target.value);
                      markDirty();
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </aside>

        {/* CENTER PANEL: Drag-and-Drop Canvas */}
        <div className="flex flex-col gap-4">
          {renderCanvasZone(
            "card",
            "Main Profile Card",
            "Widgets inside your centered translucent glass card.",
            cardWidgets,
          )}
          {renderCanvasZone(
            "below",
            "Below Card Panels",
            "Separate floating glass cards underneath (just like the guns.lol audio player bar).",
            belowWidgets,
          )}
        </div>

        {/* RIGHT PANEL: Widget Inspector */}
        <aside className="surface-card flex flex-col gap-3 p-4">
          <div className="flex items-center gap-2 border-b border-current/10 pb-2.5 text-xs font-semibold uppercase tracking-wider opacity-75">
            <Sliders size={13} /> Widget Inspector
          </div>

          <div className="grid gap-3">
              {!selected ? (
                <p className="rounded-xl border border-dashed border-current/15 p-4 text-center text-xs opacity-60">
                  Select a widget on the canvas to customize its settings and design.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold">{WIDGET_META[selected.type].label}</h3>
                      <p className="text-[11px] opacity-60">Zone: {selected.zone === "card" ? "Main Card" : "Below Card"}</p>
                    </div>
                    <button
                      type="button"
                      className="button button-secondary button-small"
                      onClick={() =>
                        updateWidget(selected.id, { zone: selected.zone === "card" ? "below" : "card" })
                      }
                    >
                      <ArrowLeftRight size={13} /> Move
                    </button>
                  </div>

                  <label className="form-field">
                    <span>Editor label</span>
                    <input
                      className="input text-xs"
                      maxLength={60}
                      value={selected.label ?? ""}
                      onChange={(e) => updateWidget(selected.id, { label: e.target.value })}
                    />
                  </label>

                  {WIDGET_META[selected.type].custom && (
                    <div className="grid gap-2.5 border-t border-current/10 pt-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider opacity-65">
                        Widget content
                      </h4>

                      {(selected.type === "custom_card" ||
                        selected.type === "custom_text" ||
                        selected.type === "custom_image" ||
                        selected.type === "custom_embed" ||
                        selected.type === "custom_countdown" ||
                        selected.type === "custom_copy" ||
                        selected.type === "custom_spotify") && (
                        <label className="form-field">
                          <span>Title / caption</span>
                          <input
                            className="input text-xs"
                            value={selected.config?.title ?? ""}
                            onChange={(e) => updateWidgetConfig(selected.id, "title", e.target.value)}
                          />
                        </label>
                      )}

                      {selected.type === "custom_countdown" && (
                        <>
                          <label className="form-field">
                            <span>Target date & time</span>
                            <input
                              type="datetime-local"
                              className="input text-xs"
                              value={selected.config?.targetDate ?? ""}
                              onChange={(e) => updateWidgetConfig(selected.id, "targetDate", e.target.value)}
                            />
                          </label>
                          <div className="form-field">
                            <span>Number style</span>
                            <StyledSelect
                              value={selected.config?.numberStyle ?? "cards"}
                              onChange={(val) => updateWidgetConfig(selected.id, "numberStyle", val)}
                              options={[
                                { value: "cards", label: "Glow Cards" },
                                { value: "flip", label: "Flip Clock" },
                                { value: "neon", label: "Neon Digits" },
                                { value: "minimal", label: "Clean Minimal" },
                                { value: "pill", label: "Pill Badges" },
                              ]}
                            />
                          </div>
                          <div className="form-field">
                            <span>Countdown color</span>
                            <div className="flex flex-wrap items-center gap-2">
                              {["#bb9aff", "#38bdf8", "#f472b6", "#4ade80", "#fbbf24", "#fb7185"].map((hex) => (
                                <button
                                  key={hex}
                                  type="button"
                                  aria-label={`Use color ${hex}`}
                                  onClick={() => updateWidgetConfig(selected.id, "badgeColor", hex)}
                                  className={`h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ${
                                    selected.config?.badgeColor === hex
                                      ? "border-white scale-110"
                                      : "border-white/20"
                                  }`}
                                  style={{ background: hex }}
                                />
                              ))}
                              <input
                                type="color"
                                className="h-7 w-9 cursor-pointer rounded border border-white/20 bg-transparent"
                                value={selected.config?.badgeColor || theme.accent}
                                onChange={(e) => updateWidgetConfig(selected.id, "badgeColor", e.target.value)}
                              />
                              {selected.config?.badgeColor && (
                                <button
                                  type="button"
                                  onClick={() => updateWidgetConfig(selected.id, "badgeColor", null)}
                                  className="text-[11px] opacity-65 hover:opacity-100"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                          </div>
                        </>
                      )}

                      {selected.type === "custom_copy" && (
                        <label className="form-field">
                          <span>Text to copy (Discord tag, email, wallet)</span>
                          <input
                            className="input text-xs"
                            placeholder="e.g. arzur#0001"
                            value={selected.config?.copyValue ?? ""}
                            onChange={(e) => updateWidgetConfig(selected.id, "copyValue", e.target.value)}
                          />
                        </label>
                      )}

                      {(selected.type === "custom_card" ||
                        selected.type === "custom_text" ||
                        selected.type === "custom_link") && (
                        <label className="form-field">
                          <span>Body / subtitle</span>
                          <textarea
                            className="input min-h-[70px] text-xs"
                            value={selected.config?.body ?? ""}
                            onChange={(e) => updateWidgetConfig(selected.id, "body", e.target.value)}
                          />
                        </label>
                      )}

                      {(selected.type === "custom_card" ||
                        selected.type === "custom_link" ||
                        selected.type === "custom_copy") && (
                        <label className="form-field">
                          <span>Button label</span>
                          <input
                            className="input text-xs"
                            value={selected.config?.buttonLabel ?? ""}
                            onChange={(e) => updateWidgetConfig(selected.id, "buttonLabel", e.target.value)}
                          />
                        </label>
                      )}

                      {(selected.type === "custom_card" ||
                        selected.type === "custom_link" ||
                        selected.type === "custom_image" ||
                        selected.type === "custom_embed" ||
                        selected.type === "custom_spotify") && (
                        <label className="form-field">
                          <span>{selected.type === "custom_spotify" ? "Spotify URL (open.spotify.com/...)" : "URL (HTTPS)"}</span>
                          <input
                            className="input text-xs"
                            placeholder={selected.type === "custom_spotify" ? "https://open.spotify.com/track/..." : "https://..."}
                            value={selected.config?.url ?? ""}
                            onChange={(e) => updateWidgetConfig(selected.id, "url", e.target.value || null)}
                          />
                        </label>
                      )}

                      {(selected.type === "custom_card" || selected.type === "custom_image") && (
                        <label className="form-field">
                          <span>Image / GIF URL (HTTPS)</span>
                          <input
                            className="input text-xs"
                            placeholder="https://..."
                            value={selected.config?.imageUrl ?? ""}
                            onChange={(e) => updateWidgetConfig(selected.id, "imageUrl", e.target.value || null)}
                          />
                        </label>
                      )}

                      {selected.type === "custom_badge" && (
                        <>
                          <label className="form-field">
                            <span>Badge text</span>
                            <input
                              className="input text-xs"
                              value={selected.config?.badgeText ?? ""}
                              onChange={(e) => updateWidgetConfig(selected.id, "badgeText", e.target.value)}
                            />
                          </label>
                          <label className="form-field">
                            <span>Dot color</span>
                            <input
                              type="color"
                              className="h-9 w-12 cursor-pointer rounded border border-current/20 bg-transparent"
                              value={selected.config?.badgeColor ?? "#bb9aff"}
                              onChange={(e) => updateWidgetConfig(selected.id, "badgeColor", e.target.value)}
                            />
                          </label>
                        </>
                      )}

                      {selected.type === "custom_divider" && (
                        <label className="form-field">
                          <span>Divider label (optional)</span>
                          <input
                            className="input text-xs"
                            value={selected.config?.dividerLabel ?? ""}
                            onChange={(e) => updateWidgetConfig(selected.id, "dividerLabel", e.target.value)}
                          />
                        </label>
                      )}

                      {selected.type === "custom_embed" && (
                        <label className="range-field">
                          <span>
                            <strong>Embed height</strong>
                            <em>{selected.config?.height ?? 180}px</em>
                          </span>
                          <input
                            type="range"
                            min={80}
                            max={520}
                            step={10}
                            value={selected.config?.height ?? 180}
                            onChange={(e) => updateWidgetConfig(selected.id, "height", Number(e.target.value))}
                          />
                        </label>
                      )}

                      <h4 className="mt-2 border-t border-current/10 pt-3 text-xs font-semibold uppercase tracking-wider opacity-65">
                        Widget style
                      </h4>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="form-field">
                          <span>Surface</span>
                          <StyledSelect
                            value={selected.style?.variant ?? "glass"}
                            onChange={(val) =>
                              updateWidgetStyle(selected.id, "variant", val as WidgetStyle["variant"])
                            }
                            options={[
                              { value: "glass", label: "Glass" },
                              { value: "tinted", label: "Tinted" },
                              { value: "solid", label: "Solid" },
                              { value: "minimal", label: "Minimal" },
                              { value: "neon", label: "Neon Glow" },
                              { value: "gradient", label: "Gradient" },
                              { value: "outline", label: "Outline" },
                              { value: "retro", label: "Cyber Grid" },
                            ]}
                          />
                        </div>
                        <div className="form-field">
                          <span>Align</span>
                          <StyledSelect
                            value={selected.style?.align ?? "center"}
                            onChange={(val) =>
                              updateWidgetStyle(selected.id, "align", val as WidgetStyle["align"])
                            }
                            options={[
                              { value: "left", label: "Left" },
                              { value: "center", label: "Center" },
                              { value: "right", label: "Right" },
                            ]}
                          />
                        </div>
                        <div className="form-field">
                          <span>Padding</span>
                          <StyledSelect
                            value={selected.style?.padding ?? "normal"}
                            onChange={(val) =>
                              updateWidgetStyle(selected.id, "padding", val as WidgetStyle["padding"])
                            }
                            options={[
                              { value: "compact", label: "Compact" },
                              { value: "normal", label: "Normal" },
                              { value: "spacious", label: "Spacious" },
                            ]}
                          />
                        </div>
                        <div className="form-field">
                          <span>Corners</span>
                          <StyledSelect
                            value={selected.style?.rounded ?? "md"}
                            onChange={(val) =>
                              updateWidgetStyle(selected.id, "rounded", val as WidgetStyle["rounded"])
                            }
                            options={[
                              { value: "sm", label: "Small" },
                              { value: "md", label: "Medium" },
                              { value: "lg", label: "Large" },
                              { value: "full", label: "Pill" },
                            ]}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
          </div>
        </aside>
      </div>

      {/* FULL-WIDTH MOUSE-RESIZABLE LIVE PREVIEW */}
      <section className="surface-card relative z-0 isolate flex flex-col gap-3 overflow-hidden p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <div>
              <h3 className="text-sm font-semibold">Live Preview</h3>
              <p className="text-[11px] opacity-60">
                Drag the left/right edges of the card to resize width, or drag the bottom bar to resize height.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: "390px", value: 390 },
              { label: "460px", value: 460 },
              { label: "560px", value: 560 },
              { label: "680px", value: 680 },
              { label: "820px", value: 820 },
              { label: "960px", value: 960 },
              { label: "1120px", value: 1120 },
            ].map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  setCardWidth(preset.value);
                  markDirty();
                }}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono transition-colors ${
                  cardWidth === preset.value
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                    : "border-current/15 opacity-70 hover:opacity-100"
                }`}
              >
                {preset.label}
              </button>
            ))}
            <span className="ml-1 rounded-lg bg-black/10 px-2.5 py-1 font-mono text-[11px] font-semibold dark:bg-white/10">
              {cardWidth}px × {previewHeight}px
            </span>
          </div>
        </div>

        <div
          className={`relative w-full overflow-auto rounded-2xl border border-white/10 p-6 text-white scene ${theme.background}`}
          style={
            {
              "--accent": theme.accent,
              "--glow": theme.glow / 100,
              "--blur": `${theme.blur}px`,
              "--card-tint": cardTint,
              "--card-opacity": String(cardOpacity),
              height: previewHeight,
              display: "grid",
              placeItems: "center",
            } as React.CSSProperties
          }
        >
          {backgroundVideoUrl.trim() ? (
            <video
              src={backgroundVideoUrl.trim()}
              autoPlay
              loop
              muted
              playsInline
              poster={initialProfile.bannerUrl ?? undefined}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 blur-[10px]"
            />
          ) : (
            initialProfile.bannerUrl && (
              <img
                src={initialProfile.bannerUrl}
                alt=""
                className="pointer-events-none fixed-none absolute inset-0 h-full w-full object-cover opacity-55 blur-[10px]"
              />
            )
          )}
          <AmbientParticles kind={particles} accent={theme.accent} contained />

          {showVolumeButton && (
            <span className="bio-volume-fab" style={{ position: "absolute", top: 14, left: 14 }}>
              <Volume2 size={18} />
            </span>
          )}

          {/* Resizable centered stage matching the live site */}
          <div
            className="relative z-10 mx-auto w-full select-none"
            style={{ maxWidth: cardWidth }}
          >
            {/* Left mouse-drag resize handle */}
            <button
              type="button"
              onMouseDown={(e) => startCardResize(e, "left")}
              aria-label="Drag to resize card width"
              title="Drag to resize card width"
              className={`group absolute -left-5 top-0 bottom-0 z-20 flex w-4 cursor-ew-resize items-center justify-center border-0 bg-transparent p-0`}
            >
              <span
                className={`h-16 w-1.5 rounded-full transition-all ${
                  resizingCard
                    ? "bg-[var(--accent)] shadow-[0_0_12px_var(--accent)]"
                    : "bg-white/25 group-hover:bg-[var(--accent)]"
                }`}
              />
            </button>

            {/* Right mouse-drag resize handle */}
            <button
              type="button"
              onMouseDown={(e) => startCardResize(e, "right")}
              aria-label="Drag to resize card width"
              title="Drag to resize card width"
              className={`group absolute -right-5 top-0 bottom-0 z-20 flex w-4 cursor-ew-resize items-center justify-center border-0 bg-transparent p-0`}
            >
              <span
                className={`h-16 w-1.5 rounded-full transition-all ${
                  resizingCard
                    ? "bg-[var(--accent)] shadow-[0_0_12px_var(--accent)]"
                    : "bg-white/25 group-hover:bg-[var(--accent)]"
                }`}
              />
            </button>

            <div className="grid gap-3">
              {cardWidgets.some((w) => w.enabled) && (
                <div className={`bio-card ${theme.card}`}>
                  {cardWidgets
                    .filter((w) => w.enabled)
                    .map((w) => {
                      if (w.type === "avatar") {
                        return (
                          <div
                            key={w.id}
                            className={`bio-avatar${avatarFrame !== "glow" ? ` frame-${avatarFrame}` : ""}`}
                          >
                            {initialProfile.avatarUrl ? (
                              <img src={initialProfile.avatarUrl} alt="" />
                            ) : (
                              initialProfile.displayName.slice(0, 1).toUpperCase()
                            )}
                          </div>
                        );
                      }
                      if (w.type === "identity") {
                        return (
                          <div key={w.id} className="grid justify-items-center gap-1">
                            <div
                              className={`bio-name${nameEffect !== "glow" ? ` effect-${nameEffect}` : ""}`}
                            >
                              {initialProfile.displayName}
                            </div>
                            <div className="bio-handle">
                              @{initialProfile.username}
                              {initialProfile.status && <span className="bio-status">{initialProfile.status}</span>}
                            </div>
                          </div>
                        );
                      }
                      if (w.type === "bio") {
                        return initialProfile.bio ? (
                          <p key={w.id} className="bio-text">
                            {initialProfile.bio}
                          </p>
                        ) : null;
                      }
                      if (w.type === "location") {
                        return location ? (
                          <p key={w.id} className="bio-location">
                            <MapPin size={14} /> {location}
                          </p>
                        ) : null;
                      }
                      if (w.type === "socials") {
                        return (
                          <div key={w.id} className="bio-links is-icons">
                            {initialProfile.socialLinks.map((link) => {
                              const Icon = iconForUrl(link.url);
                              return (
                                <a key={link.id} href={link.url} onClick={(e) => e.preventDefault()} data-label={link.label}>
                                  <Icon size={20} />
                                </a>
                              );
                            })}
                          </div>
                        );
                      }
                      if (w.type === "footer") {
                        return (
                          <footer key={w.id} className="bio-card-foot">
                            <span>
                              <Eye size={14} /> 67
                            </span>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              More about me →
                            </span>
                          </footer>
                        );
                      }
                      if (w.type === "music") {
                        return previewTrack ? (
                          <div key={w.id} className="bio-music guns-player">
                            <div className="guns-player-main">
                              <div className="guns-cover-wrap">
                                <div className="guns-cover">
                                  {previewCover ? (
                                    <img
                                      src={previewCover}
                                      alt=""
                                      className={previewYtId ? "is-yt-thumb" : undefined}
                                    />
                                  ) : (
                                    <Music2 size={20} />
                                  )}
                                </div>
                                {showVinylDisc && (
                                  <span className="guns-vinyl is-spinning">
                                    <span className="guns-vinyl-label" />
                                  </span>
                                )}
                              </div>
                              <div className="guns-player-body">
                                <div className="guns-track-title">
                                  {previewTrack.artist ? `${previewTrack.artist} - ` : ""}
                                  {previewTrack.title || "Track"}
                                </div>
                                <div className="guns-progress-row">
                                  <span className="guns-time">0:04</span>
                                  <div className="guns-range-wrap">
                                    <div className="guns-range-track">
                                      <div className="guns-range-fill" style={{ width: "28%" }} />
                                    </div>
                                  </div>
                                  <span className="guns-time">2:54</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : null;
                      }
                      if (WIDGET_META[w.type].custom) {
                        return <CustomWidget key={w.id} widget={w} />;
                      }
                      return (
                        <div key={w.id} className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs opacity-70">
                          {WIDGET_META[w.type].label}
                        </div>
                      );
                    })}
                </div>
              )}

              {belowWidgets
                .filter((w) => w.enabled)
                .map((w) => {
                  if (w.type === "music") {
                    return (
                      <div key={w.id} className="bio-music guns-player is-standalone">
                        <div className="guns-player-main">
                          <div className="guns-cover-wrap">
                            <div className="guns-cover">
                              {previewCover ? (
                                <img
                                  src={previewCover}
                                  alt=""
                                  className={previewYtId ? "is-yt-thumb" : undefined}
                                />
                              ) : (
                                <Music2 size={20} />
                              )}
                            </div>
                            {showVinylDisc && (
                              <span className="guns-vinyl is-spinning">
                                <span className="guns-vinyl-label" />
                              </span>
                            )}
                          </div>
                          <div className="guns-player-body">
                            <div className="guns-track-title">
                              {previewTrack
                                ? `${previewTrack.artist ? `${previewTrack.artist} - ` : ""}${previewTrack.title || "Track"}`
                                : "Add a song in Audio tab"}
                            </div>
                            <div className="guns-progress-row">
                              <span className="guns-time">0:04</span>
                              <div className="guns-range-wrap">
                                <div className="guns-range-track">
                                  <div className="guns-range-fill" style={{ width: "25%" }} />
                                </div>
                              </div>
                              <span className="guns-time">2:54</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  if (WIDGET_META[w.type].custom) {
                    return <CustomWidget key={w.id} widget={w} />;
                  }
                  return (
                    <div key={w.id} className="bio-panel text-center text-xs opacity-75">
                      {WIDGET_META[w.type].label}
                    </div>
                  );
                })}
            </div>
          </div>

          {resizingCard && (
            <div className="pointer-events-none absolute top-4 left-1/2 z-30 -translate-x-1/2 rounded-full border border-[var(--accent)]/50 bg-black/75 px-3 py-1 font-mono text-xs text-white backdrop-blur">
              Width: {cardWidth}px
            </div>
          )}
        </div>

        {/* Bottom mouse-drag height resize bar */}
        <button
          type="button"
          onMouseDown={startPreviewHeightResize}
          aria-label="Drag to resize preview height"
          title="Drag to resize preview height"
          className="group flex h-4 w-full cursor-ns-resize items-center justify-center rounded-lg border-0 bg-transparent p-0"
        >
          <span className="h-1.5 w-16 rounded-full bg-current/20 transition-all group-hover:w-24 group-hover:bg-[var(--accent)]" />
        </button>
      </section>
      </>
      )}

      {/* SAVE DOCK */}
      <div
        className="save-dock"
        style={{ position: "sticky", bottom: 12, zIndex: 9999 }}
      >
        <div className="save-status">
          {feedback ? (
            <span className={feedback.error ? "error-text" : "success-text"} role="status">
              {feedback.error ? "!" : <Check size={16} />}
              {feedback.text}
            </span>
          ) : (
            <span>Drag widgets to reorder or switch between Main Card and Below Card.</span>
          )}
        </div>
        <div className="save-actions">
          <button
            type="button"
            className="button button-quiet"
            onClick={undo}
            disabled={past.length === 0 || busy}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={15} /> Undo
          </button>
          <button
            type="button"
            className="button button-quiet"
            onClick={redo}
            disabled={future.length === 0 || busy}
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 size={15} /> Redo
          </button>
          <Link href="/" target="_blank" className="button button-quiet">
            <ExternalLink size={15} /> Open live page
          </Link>
          <button type="button" className="button button-quiet" onClick={resetLayout} disabled={busy}>
            <RotateCcw size={15} /> Reset default
          </button>
          <button type="button" className="button button-primary" onClick={save} disabled={busy}>
            <Save size={15} /> {busy ? "Saving..." : "Save layout"}
          </button>
        </div>
      </div>
    </div>
  );
}
