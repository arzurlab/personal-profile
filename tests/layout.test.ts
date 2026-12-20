import { describe, expect, it } from "vitest";
import { profileExtras, audioTrack, layoutWidget } from "../lib/validation";
import { DEFAULT_LAYOUT_WIDGETS, resolveLayout, resolveTracks } from "../lib/profile-features";

describe("layout and audio playlist validation", () => {
  it("validates audio tracks with optional cover art", () => {
    const valid = audioTrack.safeParse({
      id: "trk-1",
      url: "https://cdn.example.com/song.mp3",
      title: "Near Me ft. Yuuhai",
      artist: "jady",
      coverUrl: "https://cdn.example.com/cover.jpg",
    });
    expect(valid.success).toBe(true);

    const invalidUrl = audioTrack.safeParse({
      id: "trk-2",
      url: "javascript:alert(1)",
    });
    expect(invalidUrl.success).toBe(false);
  });

  it("validates custom widgets inside profileExtras", () => {
    const parsed = layoutWidget.safeParse({
      id: "custom_card-abc123",
      type: "custom_card",
      zone: "below",
      enabled: true,
      label: "Featured card",
      style: { variant: "tinted", align: "left", padding: "normal", rounded: "lg" },
      config: {
        title: "My setup",
        body: "Check out my desk.",
        buttonLabel: "Explore",
        url: "https://example.com",
      },
    });
    expect(parsed.success).toBe(true);

    const extras = profileExtras.safeParse({
      layout: {
        location: "iykyk",
        showVolumeButton: true,
        showVinylDisc: true,
        cardWidth: 480,
        cardTint: "#5b1fa6",
        cardOpacity: 55,
        widgets: [parsed.data],
      },
      tracks: [
        {
          id: "trk-main",
          url: "https://cdn.example.com/near-me.mp3",
          title: "Near Me",
          artist: "jady",
        },
      ],
    });
    expect(extras.success).toBe(true);
  });

  it("DEFAULT_LAYOUT_WIDGETS passes profileExtras validation", () => {
    const res = profileExtras.safeParse({
      layout: {
        widgets: DEFAULT_LAYOUT_WIDGETS,
      },
    });
    expect(res.success).toBe(true);
  });

  it("resolveLayout falls back to guns.lol default widgets and deduplicates ids", () => {
    const fallback = resolveLayout(undefined);
    expect(fallback.widgets.length).toBe(DEFAULT_LAYOUT_WIDGETS.length);
    expect(fallback.widgets.find((w) => w.type === "music")?.zone).toBe("below");

    const deduped = resolveLayout({
      widgets: [
        { id: "avatar", type: "avatar", zone: "card", enabled: true },
        { id: "avatar", type: "avatar", zone: "below", enabled: false },
      ],
    });
    expect(deduped.widgets).toHaveLength(1);
    expect(deduped.widgets[0].zone).toBe("card");
  });

  it("resolveTracks merges legacy musicUrl with playlist tracks without duplicates", () => {
    const tracks = resolveTracks(
      {
        musicUrl: "https://cdn.example.com/first.mp3",
        trackTitle: "First",
        trackArtist: "Artist A",
      },
      [
        {
          id: "trk-2",
          url: "https://cdn.example.com/second.mp3",
          title: "Second",
          artist: "Artist B",
        },
      ],
    );
    expect(tracks).toHaveLength(2);
    expect(tracks[0].url).toBe("https://cdn.example.com/first.mp3");
    expect(tracks[1].url).toBe("https://cdn.example.com/second.mp3");

    const noDup = resolveTracks(
      { musicUrl: "https://cdn.example.com/first.mp3", trackTitle: "First" },
      [{ id: "trk-1", url: "https://cdn.example.com/first.mp3", title: "First" }],
    );
    expect(noDup).toHaveLength(1);
  });
});
