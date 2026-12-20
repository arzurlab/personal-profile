/* eslint-disable @next/next/no-img-element */
import type { publicProfile } from "@/lib/data";

export type PublicProfile = Awaited<ReturnType<typeof publicProfile>>;

/** Class + CSS variables shared by the main and about pages (always dark, like a bio page). */
export function sceneProps(profile: PublicProfile) {
  const theme = profile.theme.configuration;
  const layout = profile.layout;
  return {
    className: `dark bio-page scene ${theme.background} font-${theme.font}`,
    style: {
      "--accent": theme.accent,
      "--glow": theme.glow / 100,
      "--blur": `${theme.blur}px`,
      "--card-width": `${layout.cardWidth}px`,
      "--card-opacity": String(layout.cardOpacity),
      ...(layout.cardTint ? { "--card-tint": layout.cardTint } : {}),
    } as React.CSSProperties,
  };
}

/** Full-bleed blurred video or banner behind the card, when set. */
export function BioBackdrop({
  bannerUrl,
  videoUrl,
}: {
  bannerUrl: string | null;
  videoUrl?: string | null;
}) {
  if (!bannerUrl && !videoUrl) return null;
  return (
    <div className="bio-backdrop" aria-hidden="true">
      {videoUrl ? (
        <video src={videoUrl} autoPlay loop muted playsInline poster={bannerUrl ?? undefined} />
      ) : (
        bannerUrl && <img src={bannerUrl} alt="" />
      )}
    </div>
  );
}
