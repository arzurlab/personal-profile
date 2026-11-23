/* eslint-disable @next/next/no-img-element */
import type { publicProfile } from "@/lib/data";

export type PublicProfile = Awaited<ReturnType<typeof publicProfile>>;

/** Class + CSS variables shared by the main and about pages (always dark, like a bio page). */
export function sceneProps(profile: PublicProfile) {
  const theme = profile.theme.configuration;
  return {
    className: `dark bio-page scene ${theme.background} font-${theme.font}`,
    style: {
      "--accent": theme.accent,
      "--glow": theme.glow / 100,
      "--blur": `${theme.blur}px`,
    } as React.CSSProperties,
  };
}

/** Full-bleed blurred banner behind the card, when a banner is set. */
export function BioBackdrop({ bannerUrl }: { bannerUrl: string | null }) {
  if (!bannerUrl) return null;
  return (
    <div className="bio-backdrop" aria-hidden="true">
      <img src={bannerUrl} alt="" />
    </div>
  );
}
