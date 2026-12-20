"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, AtSign, Eye, MapPin, Volume2, VolumeX } from "lucide-react";
import { BioBackdrop, sceneProps, type PublicProfile } from "@/components/bio-scene";
import { AmbientParticles } from "@/components/ambient-particles";
import { AboutCard, SetupSpecs } from "@/components/about-card";
import { CustomWidget } from "@/components/custom-widget";
import { DiscordPresence } from "@/components/discord-presence";
import { MusicPlayer } from "@/components/music-player";
import { NoteBox } from "@/components/note-box";
import { SocialLinks } from "@/components/social-links";
import { SteamPresence } from "@/components/steam-presence";
import { VisitorTracker } from "@/components/visitor-tracker";
import type { LayoutWidget } from "@/lib/validation";

export function ProfileView({
  profile,
  views,
  messages,
}: {
  profile: PublicProfile;
  views: number;
  messages: { id: string; content: string }[];
}) {
  const { features, layout, audioTracks } = profile;
  const [entered, setEntered] = useState(!features.enterScreen);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const theme = profile.theme.configuration;

  const hasAudio = audioTracks.length > 0;
  const cardWidgets = layout.widgets.filter((w) => w.zone === "card" && w.enabled);
  const belowWidgets = layout.widgets.filter((w) => w.zone === "below" && w.enabled);
  const avatarFrameClass =
    layout.avatarFrame && layout.avatarFrame !== "glow" ? ` frame-${layout.avatarFrame}` : "";
  const nameEffectClass =
    layout.nameEffect && layout.nameEffect !== "glow" ? ` effect-${layout.nameEffect}` : "";

  function renderWidget(widget: LayoutWidget, isBelow: boolean): ReactNode {
    switch (widget.type) {
      case "avatar":
        return (
          <div className={`bio-avatar${avatarFrameClass}`} key={widget.id}>
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={`${profile.displayName} avatar`} />
            ) : (
              <span>{profile.displayName.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
        );

      case "identity":
        return (
          <div key={widget.id} style={{ display: "grid", justifyItems: "center", gap: 4 }}>
            <h1 className={`bio-name${nameEffectClass}`}>{profile.displayName}</h1>
            <p className="bio-handle">
              <AtSign size={13} />
              {profile.username}
              {profile.status && <span className="bio-status">{profile.status}</span>}
            </p>
          </div>
        );

      case "bio":
        return profile.bio ? (
          <p key={widget.id} className="bio-text">
            {profile.bio}
          </p>
        ) : null;

      case "location":
        return layout.location ? (
          <p key={widget.id} className="bio-location">
            <MapPin size={14} />
            <span>{layout.location}</span>
          </p>
        ) : null;

      case "about":
        return (
          <AboutCard
            key={widget.id}
            about={profile.about}
            links={profile.socialLinks}
            showLocalTime={features.localTime}
          />
        );

      case "discord":
        return profile.discordId ? (
          <div className="bio-presence" key={widget.id}>
            <DiscordPresence discordId={profile.discordId} initialPresence={profile.discordPresence} />
          </div>
        ) : null;

      case "steam":
        return profile.steamId ? (
          <div className="bio-presence" key={widget.id}>
            <SteamPresence steamId={profile.steamId} initialData={profile.steamProfile} variant="compact" />
          </div>
        ) : null;

      case "socials":
        return (
          <SocialLinks
            key={widget.id}
            links={profile.socialLinks}
            pagePath="/"
            analyticsEnabled={profile.analyticsEnabled}
          />
        );

      case "music":
        return hasAudio ? (
          <MusicPlayer
            key={widget.id}
            tracks={audioTracks}
            started={entered}
            muted={muted}
            volume={volume}
            onToggleMute={() => setMuted((m) => !m)}
            showVinyl={layout.showVinylDisc}
            standalone={isBelow}
          />
        ) : null;

      case "footer":
        return (
          <footer key={widget.id} className="bio-card-foot">
            <span title="Profile views">
              <Eye size={14} /> {views.toLocaleString()}
            </span>
            {features.aboutPage && (
              <Link href="/about-introduction">
                More about me <ArrowRight size={14} />
              </Link>
            )}
          </footer>
        );

      case "setup":
        return profile.setupGroups.length > 0 ? <SetupSpecs key={widget.id} groups={profile.setupGroups} /> : null;

      case "noteBox":
        return <NoteBox key={widget.id} />;

      case "messageWall":
        return messages.length > 0 ? (
          <section key={widget.id} className="bio-panel" aria-label="Notes from visitors">
            <h2 className="bio-panel-title">Notes from visitors</h2>
            <ul className="bio-wall">
              {messages.map((message) => (
                <li key={message.id}>{message.content}</li>
              ))}
            </ul>
          </section>
        ) : null;

      default:
        return <CustomWidget key={widget.id} widget={widget} />;
    }
  }

  return (
    <main {...sceneProps(profile)}>
      <BioBackdrop bannerUrl={profile.bannerUrl} videoUrl={layout.backgroundVideoUrl} />
      <AmbientParticles kind={layout.particles} accent={theme.accent} />
      <VisitorTracker analyticsEnabled={profile.analyticsEnabled} />

      {!entered && (
        <button type="button" className="bio-enter" onClick={() => setEntered(true)}>
          <span>{layout.enterText || "click to enter"}</span>
        </button>
      )}

      {entered && hasAudio && layout.showVolumeButton && (
        <div className="bio-volume-dock">
          <button
            type="button"
            className="bio-volume-fab"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted || volume === 0 ? "Unmute audio" : "Mute audio"}
            title={muted || volume === 0 ? "Unmute" : "Mute"}
          >
            {muted || volume === 0 ? <VolumeX size={19} /> : <Volume2 size={19} />}
          </button>
          <input
            type="range"
            className="bio-volume-slider"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            aria-label="Audio volume"
            onChange={(event) => {
              const next = Number(event.target.value);
              setVolume(next);
              if (next > 0 && muted) setMuted(false);
            }}
          />
        </div>
      )}

      <div className={`bio-stage ${entered ? "is-entered" : ""}`} aria-hidden={!entered}>
        {cardWidgets.length > 0 && (
          <article className={`bio-card ${theme.card}`}>
            {cardWidgets.map((widget) => renderWidget(widget, false))}
          </article>
        )}

        {belowWidgets.map((widget) => renderWidget(widget, true))}
      </div>
    </main>
  );
}
