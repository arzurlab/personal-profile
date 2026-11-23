"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, AtSign, Eye } from "lucide-react";
import { BioBackdrop, sceneProps, type PublicProfile } from "@/components/bio-scene";
import { AboutCard, SetupSpecs } from "@/components/about-card";
import { DiscordPresence } from "@/components/discord-presence";
import { MusicPlayer } from "@/components/music-player";
import { NoteBox } from "@/components/note-box";
import { SocialLinks } from "@/components/social-links";
import { SteamPresence } from "@/components/steam-presence";
import { VisitorTracker } from "@/components/visitor-tracker";

export function ProfileView({
  profile,
  views,
  messages,
}: {
  profile: PublicProfile;
  views: number;
  messages: { id: string; content: string }[];
}) {
  const { features } = profile;
  const [entered, setEntered] = useState(!features.enterScreen);
  const theme = profile.theme.configuration;

  return (
    <main {...sceneProps(profile)}>
      <BioBackdrop bannerUrl={profile.bannerUrl} />
      <VisitorTracker analyticsEnabled={profile.analyticsEnabled} />

      {!entered && (
        <button type="button" className="bio-enter" onClick={() => setEntered(true)}>
          <span>click to enter</span>
        </button>
      )}

      <div className={`bio-stage ${entered ? "is-entered" : ""}`} aria-hidden={!entered}>
        <article className={`bio-card ${theme.card}`}>
          <div className="bio-avatar">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={`${profile.displayName} avatar`} />
            ) : (
              <span>{profile.displayName.slice(0, 1).toUpperCase()}</span>
            )}
          </div>

          <h1 className="bio-name">{profile.displayName}</h1>
          <p className="bio-handle">
            <AtSign size={13} />
            {profile.username}
            {profile.status && <span className="bio-status">{profile.status}</span>}
          </p>
          {profile.bio && <p className="bio-text">{profile.bio}</p>}

          {profile.about.enabled && <AboutCard about={profile.about} links={profile.socialLinks} showLocalTime={features.localTime} />}

          <SocialLinks links={profile.socialLinks} pagePath="/" analyticsEnabled={profile.analyticsEnabled} />

          {(profile.discordId || profile.steamId) && (
            <div className="bio-presence">
              {profile.discordId && (
                <DiscordPresence discordId={profile.discordId} initialPresence={profile.discordPresence} />
              )}
              {profile.steamId && (
                <SteamPresence steamId={profile.steamId} initialData={profile.steamProfile} variant="compact" />
              )}
            </div>
          )}

          {profile.musicUrl && (
            <MusicPlayer
              url={profile.musicUrl}
              title={profile.trackTitle}
              artist={profile.trackArtist}
              started={entered}
            />
          )}

          {(features.viewCounter || features.aboutPage) && (
            <footer className="bio-card-foot">
              {features.viewCounter ? (
                <span title="Profile views">
                  <Eye size={14} /> {views.toLocaleString()}
                </span>
              ) : (
                <span />
              )}
              {features.aboutPage && (
                <Link href="/about-introduction">
                  More about me <ArrowRight size={14} />
                </Link>
              )}
            </footer>
          )}
        </article>

        {profile.showSetupOnMain && <SetupSpecs groups={profile.setupGroups} />}

        {profile.messagesEnabled && <NoteBox />}

        {profile.publicMessages && messages.length > 0 && (
          <section className="bio-panel" aria-label="Notes from visitors">
            <h2 className="bio-panel-title">Notes from visitors</h2>
            <ul className="bio-wall">
              {messages.map((message) => (
                <li key={message.id}>{message.content}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
