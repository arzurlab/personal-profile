import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { defaultTheme, themeConfig, socialLink, profileExtras } from "@/lib/validation";
import {
  ABOUT_DEFAULTS,
  ABOUT_DETAILS_DEFAULTS,
  resolveExtras,
  resolveLayout,
  resolveTracks,
} from "@/lib/profile-features";
import { getSteamProfile } from "@/lib/steam";
import { AVATAR_TRANSFORM, BANNER_TRANSFORM, cloudinaryVariant } from "@/lib/image-url";
import { z } from "zod";
import type { Profile } from "@/generated/prisma/client";

export function editableProfile(profile: Profile) {
  const {
    displayName,
    username,
    bio,
    status,
    avatarUrl,
    bannerUrl,
    musicUrl,
    trackTitle,
    trackArtist,
    seoTitle,
    seoDescription,
    discordId,
    steamId,
    publicMessages,
    messagesEnabled,
    analyticsEnabled,
    retentionDays,
  } = profile;
  return {
    displayName,
    username,
    bio,
    status,
    avatarUrl,
    bannerUrl,
    musicUrl,
    trackTitle,
    trackArtist,
    seoTitle,
    seoDescription,
    discordId: discordId || null,
    steamId: steamId || null,
    publicMessages,
    messagesEnabled,
    analyticsEnabled,
    retentionDays,
    socialLinks: parseLinks(profile.socialLinks),
    extras: editableExtras(profile.extras),
  };
}

function parseLinks(value: unknown) {
  return z.array(socialLink).safeParse(value).data || [];
}

export function parseExtras(value: unknown) {
  return profileExtras.safeParse(value).data || {};
}

/** Extras for the editor, with the About and Layout defaults filled in so they get saved. */
function editableExtras(value: unknown) {
  const extras = parseExtras(value);
  return {
    setup: extras.setup ?? {},
    about: { ...ABOUT_DEFAULTS, ...(extras.about ?? {}) },
    features: extras.features ?? {},
    aboutDetails: { ...ABOUT_DETAILS_DEFAULTS, ...(extras.aboutDetails ?? {}) },
    tracks: extras.tracks ?? [],
    layout: resolveLayout(extras.layout),
  };
}

export async function ensureProfile() {
  const profile =
    (await db.profile.findUnique({ where: { id: "main" } })) ||
    (await db.profile.create({ data: { id: "main" } }));
  if ((await db.theme.count({ where: { profileId: "main" } })) === 0)
    await db.theme.create({
      data: {
        profileId: "main",
        name: "Nebula",
        configuration: defaultTheme,
        isActive: true,
      },
    });
  return profile;
}

export async function getDiscordPresence(discordId?: string | null) {
  if (!discordId || !/^\d{17,20}$/.test(discordId.trim())) return null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`https://api.lanyard.rest/v1/users/${discordId.trim()}?_t=${Date.now()}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success && json?.data ? json.data : null;
  } catch {
    return null;
  }
}

/**
 * Wrapped in React's cache(): generateMetadata and the page both call this, and
 * within one request they now share a single DB read plus Lanyard/Steam fetch.
 */
export const publicProfile = cache(async function publicProfile() {
  const profile = await ensureProfile();
  const [theme, discordPresence, steamProfile] = await Promise.all([
    db.theme.findFirst({
      where: { profileId: "main", isActive: true },
      orderBy: { createdAt: "asc" },
    }),
    getDiscordPresence(profile.discordId),
    getSteamProfile(profile.steamId),
  ]);
  return {
    displayName: profile.displayName,
    username: profile.username,
    bio: profile.bio,
    status: profile.status,
    // Public pages get resized, compressed variants; the editor keeps the originals.
    avatarUrl: cloudinaryVariant(profile.avatarUrl, AVATAR_TRANSFORM),
    bannerUrl: cloudinaryVariant(profile.bannerUrl, BANNER_TRANSFORM),
    musicUrl: profile.musicUrl,
    trackTitle: profile.trackTitle,
    trackArtist: profile.trackArtist,
    seoTitle: profile.seoTitle,
    seoDescription: profile.seoDescription,
    discordId: profile.discordId || null,
    discordPresence,
    steamId: profile.steamId || null,
    steamProfile,
    socialLinks: parseLinks(profile.socialLinks),
    ...(() => {
      const parsed = parseExtras(profile.extras);
      const resolved = resolveExtras(parsed);
      return {
        ...resolved,
        audioTracks: resolveTracks(profile, parsed.tracks),
      };
    })(),
    messagesEnabled: profile.messagesEnabled,
    publicMessages: profile.publicMessages,
    analyticsEnabled: profile.analyticsEnabled,
    theme: theme
      ? {
          id: theme.id,
          name: theme.name,
          configuration:
            themeConfig.safeParse(theme.configuration).data || defaultTheme,
        }
      : { id: "default", name: "Nebula", configuration: defaultTheme },
  };
});
