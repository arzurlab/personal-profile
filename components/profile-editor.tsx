"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  BellRing,
  CircleHelp,
  Clock3,
  Cpu,
  ExternalLink,
  Eye,
  FolderGit2,
  ImageIcon,
  Laptop,
  Link2,
  MessageSquareText,
  MousePointerClick,
  Music2,
  Plus,
  Radio,
  Save,
  Search,
  Sparkles,
  Trash2,
  UserRound,
  Zap,
} from "lucide-react";
import { SectionHeader } from "@/components/dashboard-ui";
import { MediaUploader } from "@/components/media-uploader";
import { AVAILABILITY, FEATURE_DEFAULTS, SETUP_FIELDS } from "@/lib/profile-features";
import type { AboutDetails, AboutInfo, ContactLink, FaqItem, FeatureToggles, ProjectItem, SetupSpecs } from "@/lib/validation";

type SocialLink = { id: string; label: string; url: string };
type Extras = {
  setup: SetupSpecs;
  about: AboutInfo;
  features: FeatureToggles;
  aboutDetails: AboutDetails;
};
type ListKey = "services" | "stack" | "currently" | "process";

/** Lists are edited one item per line; blank lines are dropped on save. */
const cleanList = (items: string[] | undefined) =>
  (items ?? []).map((item) => item.trim()).filter(Boolean);
type Profile = {
  displayName: string;
  username: string;
  bio: string;
  status: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  musicUrl: string | null;
  trackTitle: string | null;
  trackArtist: string | null;
  discordId?: string | null;
  steamId?: string | null;
  extras: Extras;
  seoTitle: string;
  seoDescription: string;
  socialLinks: SocialLink[];
  publicMessages: boolean;
  messagesEnabled: boolean;
  analyticsEnabled: boolean;
  retentionDays: number;
};

/** Big on/off row: icon, title, live "Currently ON/OFF" line, switch. */
function FeatureToggle({
  icon,
  title,
  on,
  onText,
  offText,
  onChange,
}: {
  icon: ReactNode;
  title: string;
  on: boolean;
  onText: string;
  offText: string;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="setting-row">
      <span className="setting-icon">{icon}</span>
      <span className="setting-copy">
        <strong>{title}</strong>
        <small>{on ? `Currently ON — ${onText}` : `Currently OFF — ${offText}`}</small>
      </span>
      <input
        className="switch-input"
        type="checkbox"
        checked={on}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switch-track" aria-hidden="true">
        <span />
      </span>
    </label>
  );
}

/** Smaller switch used inside a feature (e.g. "Show on main page"). */
function SubToggle({
  label,
  on,
  onText,
  offText,
  onChange,
}: {
  label: string;
  on: boolean;
  onText: string;
  offText: string;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 p-2 rounded-lg cursor-pointer hover:bg-white/50 dark:hover:bg-white/[0.03] transition-colors">
      <span className="flex flex-col">
        <span className="text-xs font-mono font-medium text-slate-700 dark:text-white/90">{label}</span>
        <span className="text-[11px] text-slate-500 dark:text-white/40">{on ? onText : offText}</span>
      </span>
      <input
        className="switch-input"
        type="checkbox"
        checked={on}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="switch-track" aria-hidden="true">
        <span />
      </span>
    </label>
  );
}

function HiddenNotice({ children }: { children: ReactNode }) {
  return (
    <div className="p-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100/60 dark:bg-white/[0.02] text-xs font-mono text-slate-600 dark:text-white/50 flex items-center gap-2">
      <span>●</span>
      <span>{children}</span>
    </div>
  );
}

export function ProfileEditor({
  initial,
  discordWebhookReady = false,
}: {
  initial: Profile;
  /** Whether DISCORD_WEBHOOK_URL is set on the server. */
  discordWebhookReady?: boolean;
}) {
  const [profile, setProfile] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    error: boolean;
  } | null>(null);

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile((previous) => ({ ...previous, [key]: value }));
    setFeedback(null);
  }
  function updateLink(index: number, key: keyof SocialLink, value: string) {
    update(
      "socialLinks",
      profile.socialLinks.map((link, i) =>
        i === index ? { ...link, [key]: value } : link,
      ),
    );
  }
  function addLink() {
    let count = 1;
    while (profile.socialLinks.some((link) => link.id === `link-${count}`))
      count++;
    update("socialLinks", [
      ...profile.socialLinks,
      { id: `link-${count}`, label: "New link", url: "" },
    ]);
  }

  function updateExtras<S extends keyof Extras, K extends keyof Extras[S]>(
    section: S,
    key: K,
    value: Extras[S][K],
  ) {
    setProfile((previous) => ({
      ...previous,
      extras: {
        ...previous.extras,
        [section]: { ...previous.extras[section], [key]: value },
      },
    }));
    setFeedback(null);
  }

  const { setup, about, features, aboutDetails: details } = profile.extras;
  const feature = (key: keyof FeatureToggles) => features[key] ?? FEATURE_DEFAULTS[key];
  const setupOn = setup.enabled !== false;
  const aboutOn = about.enabled !== false;
  const setupType = setup.setupType || "desktop";
  const availability = about.availability ?? "open";
  const projects = details.projects ?? [];
  const faq = details.faq ?? [];
  const contactLinks = details.contactLinks ?? [];
  function setContactLinks(next: ContactLink[]) {
    updateExtras("aboutDetails", "contactLinks", next);
  }
  function setFaq(next: FaqItem[]) {
    updateExtras("aboutDetails", "faq", next);
  }
  // Browser-reported zones, for the time zone picker's suggestions.
  const timeZones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];

  function setProjects(next: ProjectItem[]) {
    updateExtras("aboutDetails", "projects", next);
  }
  function updateProject(index: number, patch: Partial<ProjectItem>) {
    setProjects(projects.map((project, i) => (i === index ? { ...project, ...patch } : project)));
  }
  function addProject() {
    let count = 1;
    while (projects.some((project) => project.id === `project-${count}`)) count++;
    setProjects([...projects, { id: `project-${count}`, title: "New project", description: "", tags: [], url: null }]);
  }

  async function save() {
    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...profile,
          status: profile.status || null,
          avatarUrl: profile.avatarUrl || null,
          bannerUrl: profile.bannerUrl || null,
          musicUrl: profile.musicUrl || null,
          trackTitle: profile.trackTitle || null,
          trackArtist: profile.trackArtist || null,
          discordId: profile.discordId || null,
          steamId: profile.steamId || null,
          extras: {
            ...profile.extras,
            about: { ...about, portfolioUrl: about.portfolioUrl || null },
            aboutDetails: {
              ...details,
              contactUrl: details.contactUrl || null,
              services: cleanList(details.services),
              stack: cleanList(details.stack),
              currently: cleanList(details.currently),
              contactLinks: contactLinks
                .map((link) => ({ label: link.label.trim(), url: link.url.trim() }))
                .filter((link) => link.label && link.url),
              faq: faq
                .map((item) => ({ question: item.question.trim(), answer: item.answer.trim() }))
                .filter((item) => item.question && item.answer),
              process: cleanList(details.process),
              projects: projects.map((project) => ({
                ...project,
                url: project.url || null,
                tags: cleanList(project.tags),
              })),
            },
          },
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Could not save your profile.");
      setFeedback({
        text: "Profile published. Your changes are live.",
        error: false,
      });
    } catch (error) {
      setFeedback({
        text:
          error instanceof Error
            ? error.message
            : "Could not save your profile.",
        error: true,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="editor-layout">
      <div className="editor-main">
        <section className="surface-card editor-section">
          <SectionHeader
            title="Your identity"
            detail="The essentials visitors see first."
            action={
              <span className="section-icon">
                <UserRound size={19} />
              </span>
            }
          />
          <div className="field-grid two-col">
            <label className="form-field">
              <span>
                Display name <b>*</b>
              </span>
              <input
                className="input"
                maxLength={60}
                value={profile.displayName}
                onChange={(event) => update("displayName", event.target.value)}
                placeholder="Your name"
              />
            </label>
            <label className="form-field">
              <span>
                Username <b>*</b>
              </span>
              <div className="input-prefix">
                <span>@</span>
                <input
                  className="input"
                  maxLength={30}
                  value={profile.username}
                  onChange={(event) => update("username", event.target.value)}
                  placeholder="username"
                />
              </div>
            </label>
            <label className="form-field">
              <span>
                Public status <small>optional</small>
              </span>
              <input
                className="input"
                maxLength={80}
                value={profile.status || ""}
                onChange={(event) => update("status", event.target.value)}
                placeholder="Working on something new"
              />
            </label>
          </div>
          <label className="form-field">
            <span>
              Biography <small>{profile.bio.length}/500</small>
            </span>
            <textarea
              className="input textarea"
              rows={5}
              maxLength={500}
              value={profile.bio}
              onChange={(event) => update("bio", event.target.value)}
              placeholder="Tell people a little about yourself..."
            />
          </label>
        </section>

        <section className="surface-card editor-section">
          <SectionHeader
            title="Images & audio"
            detail="Upload directly to Cloudinary or link secure media URLs."
            action={
              <span className="section-icon">
                <ImageIcon size={19} />
              </span>
            }
          />
          <div className="field-grid two-col">
            <MediaUploader
              label="Avatar image"
              helperText="Square format (PNG, JPG, WEBP)"
              type="avatar"
              value={profile.avatarUrl}
              onChange={(url) => update("avatarUrl", url)}
              placeholder="https://example.com/avatar.jpg"
            />
            <MediaUploader
              label="Banner image"
              helperText="Wide format (PNG, JPG, WEBP)"
              type="banner"
              value={profile.bannerUrl}
              onChange={(url) => update("bannerUrl", url)}
              placeholder="https://example.com/banner.jpg"
            />
          </div>
          <div className="editor-divider" />
          <div className="editor-subheading">
            <Music2 size={17} />
            <strong>Profile soundtrack</strong>
            <span>optional</span>
          </div>
          <div className="field-grid">
            <MediaUploader
              label="Soundtrack audio"
              helperText="MP3, WAV, OGG, M4A up to 30MB"
              type="audio"
              value={profile.musicUrl}
              onChange={(url) => update("musicUrl", url)}
              placeholder="https://example.com/track.mp3"
              onAudioMetadata={({ title, artist }) => {
                if (title && !profile.trackTitle) update("trackTitle", title);
                if (artist && !profile.trackArtist) update("trackArtist", artist);
              }}
            />
            <div className="field-grid two-col">
              <label className="form-field">
                <span>Track title</span>
                <input
                  className="input"
                  value={profile.trackTitle || ""}
                  onChange={(event) => update("trackTitle", event.target.value)}
                  placeholder="Song title"
                />
              </label>
              <label className="form-field">
                <span>Artist</span>
                <input
                  className="input"
                  value={profile.trackArtist || ""}
                  onChange={(event) =>
                    update("trackArtist", event.target.value)
                  }
                  placeholder="Artist name"
                />
              </label>
            </div>
          </div>
        </section>

        <section className="surface-card editor-section">
          <SectionHeader
            title="Social links"
            detail="Put your favorite places within reach."
            action={
              <span className="section-icon">
                <Link2 size={19} />
              </span>
            }
          />
          <div className="social-editor-list">
            {profile.socialLinks.map((link, index) => (
              <div className="social-editor-row" key={index}>
                <div className="social-editor-number">
                  {String(index + 1).padStart(2, "0")}
                </div>
                <div className="social-editor-fields">
                  <label className="form-field">
                    <span>Label</span>
                    <input
                      className="input"
                      value={link.label}
                      onChange={(event) =>
                        updateLink(index, "label", event.target.value)
                      }
                      placeholder="GitHub"
                    />
                  </label>
                  <label className="form-field">
                    <span>Identifier</span>
                    <input
                      className="input"
                      value={link.id}
                      onChange={(event) =>
                        updateLink(index, "id", event.target.value)
                      }
                      placeholder="github"
                    />
                  </label>
                  <label className="form-field social-editor-url">
                    <span>HTTPS URL</span>
                    <input
                      className="input"
                      type="url"
                      value={link.url}
                      onChange={(event) =>
                        updateLink(index, "url", event.target.value)
                      }
                      placeholder="https://..."
                    />
                  </label>
                </div>
                <button
                  className="icon-button danger"
                  type="button"
                  aria-label={`Remove ${link.label}`}
                  onClick={() =>
                    update(
                      "socialLinks",
                      profile.socialLinks.filter((_, i) => i !== index),
                    )
                  }
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          {profile.socialLinks.length === 0 && (
            <div className="mini-empty">
              <Link2 size={19} />
              <span>No links added yet.</span>
            </div>
          )}
          <button
            className="button button-secondary"
            type="button"
            onClick={addLink}
            disabled={profile.socialLinks.length >= 12}
          >
            <Plus size={16} /> Add social link
          </button>
        </section>

        <section className="surface-card editor-section">
          <SectionHeader
            title="Gaming identity & live presence"
            detail="Connect your Discord ID to display live in-game status and Spotify via Lanyard."
            action={
              <span className="section-icon">
                <Radio size={19} />
              </span>
            }
          />
          <div className="field-grid two-col">
            <label className="form-field">
              <span>
                Discord user ID <small>Lanyard presence (17-20 digits)</small>
              </span>
              <input
                className="input"
                maxLength={30}
                value={profile.discordId || ""}
                onChange={(event) => update("discordId", event.target.value)}
                placeholder="e.g. 290926798626357249"
              />
            </label>
            <label className="form-field">
              <span>
                Steam Vanity Name or SteamID64 <small>live sync</small>
              </span>
              <input
                className="input"
                maxLength={80}
                value={profile.steamId || ""}
                onChange={(event) => update("steamId", event.target.value)}
                placeholder="e.g. gabelogannewell or 76561197960287930"
              />
            </label>
            <div className="two-col-span p-3 rounded-lg border border-indigo-500/25 bg-indigo-500/5 text-xs font-mono space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/20 pb-2">
                <span className="text-slate-900 dark:text-white/90 font-medium">
                  📡 Live Presence Integrations:
                </span>
                <a
                  href="https://discord.gg/lanyard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded bg-[#5865F2] hover:bg-[#4752c4] text-white text-[11px] font-semibold transition-colors flex items-center gap-1 shrink-0"
                >
                  Join Lanyard Discord ↗
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600 dark:text-white/60 text-[11px] leading-relaxed">
                <div>
                  <strong className="text-slate-900 dark:text-white/80 block mb-0.5">🎮 Steam Live Sync:</strong>
                  Enter your Steam custom vanity URL name or 17-digit SteamID64. If your Steam profile is public, your live in-game status, top games, and total hours played are automatically synchronized!
                </div>
                <div>
                  <strong className="text-slate-900 dark:text-white/80 block mb-0.5">💬 Discord Live Presence:</strong>
                  Lanyard reads your live Discord game and Spotify status in real-time. Make sure your Discord account is joined in the free Lanyard server.
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="surface-card editor-section" id="editor-features">
          <SectionHeader
            title="Page features"
            detail="Switch parts of your public page on or off. Changes go live when you publish."
            action={
              <span className="section-icon">
                <Sparkles size={19} />
              </span>
            }
          />
          <div className="setting-list">
            <FeatureToggle
              icon={<MousePointerClick size={20} strokeWidth={1.8} />}
              title="&quot;Click to enter&quot; screen"
              on={feature("enterScreen")}
              onText="Visitors click once to enter; your soundtrack starts on that click"
              offText="Profile shows immediately; music waits for the play button"
              onChange={(on) => updateExtras("features", "enterScreen", on)}
            />
            <FeatureToggle
              icon={<Eye size={20} strokeWidth={1.8} />}
              title="Profile view counter"
              on={feature("viewCounter")}
              onText="Total views are shown on your card"
              offText="View count is hidden (still recorded in Analytics)"
              onChange={(on) => updateExtras("features", "viewCounter", on)}
            />
            <FeatureToggle
              icon={<BookOpen size={20} strokeWidth={1.8} />}
              title="About page (/about-introduction)"
              on={feature("aboutPage")}
              onText="A “More about me” link opens the longer page"
              offText="Link is hidden and the page redirects to your profile"
              onChange={(on) => updateExtras("features", "aboutPage", on)}
            />
            <FeatureToggle
              icon={<MessageSquareText size={20} strokeWidth={1.8} />}
              title="Anonymous note box"
              on={profile.messagesEnabled}
              onText="Visitors can send you a private note"
              offText="The note button is hidden"
              onChange={(on) => update("messagesEnabled", on)}
            />
            <FeatureToggle
              icon={<Radio size={20} strokeWidth={1.8} />}
              title="Public notes wall"
              on={profile.publicMessages}
              onText="Notes you approve are shown under your card"
              offText="Approved notes stay private"
              onChange={(on) => update("publicMessages", on)}
            />
            <FeatureToggle
              icon={<Clock3 size={20} strokeWidth={1.8} />}
              title="Local time & reply time"
              on={feature("localTime")}
              onText="Your live local time and typical reply time show in About me"
              offText="Time line is hidden"
              onChange={(on) => updateExtras("features", "localTime", on)}
            />
            <FeatureToggle
              icon={<BellRing size={20} strokeWidth={1.8} />}
              title="Discord ping on new notes"
              on={feature("notifyDiscord")}
              onText={
                discordWebhookReady
                  ? "Each new anonymous note is posted to your Discord channel"
                  : "Waiting for setup: add DISCORD_WEBHOOK_URL to your environment"
              }
              offText="No Discord alerts; check Dashboard → Messages yourself"
              onChange={(on) => updateExtras("features", "notifyDiscord", on)}
            />
          </div>
        </section>

        <section className="surface-card editor-section" id="editor-about">
          <SectionHeader
            title="About me"
            detail="A light intro — nickname, what you do, where to find your work. Nothing too personal."
            action={
              <span className="section-icon">
                <Zap size={19} />
              </span>
            }
          />
          <div className="setting-list mb-4">
            <FeatureToggle
              icon={<UserRound size={20} strokeWidth={1.8} />}
              title="Show About me on profile"
              on={aboutOn}
              onText="Nickname, role, team and portfolio are visible to visitors"
              offText="About me is hidden from your profile and about page"
              onChange={(on) => updateExtras("about", "enabled", on)}
            />
          </div>
          {!aboutOn && (
            <div className="mb-4">
              <HiddenNotice>About me is hidden. Your text is kept for when you switch it back on.</HiddenNotice>
            </div>
          )}
          <div className="field-grid two-col">
            <label className="form-field">
              <span>Nickname</span>
              <input
                className="input"
                maxLength={40}
                value={about.nickname || ""}
                onChange={(event) => updateExtras("about", "nickname", event.target.value)}
                placeholder="Arzur"
              />
            </label>
            <label className="form-field">
              <span>Role</span>
              <input
                className="input"
                maxLength={60}
                value={about.role || ""}
                onChange={(event) => updateExtras("about", "role", event.target.value)}
                placeholder="dev / network"
              />
            </label>
            <label className="form-field">
              <span>
                Team <small>shown as “Freelance with …”</small>
              </span>
              <input
                className="input"
                maxLength={80}
                value={about.team || ""}
                onChange={(event) => updateExtras("about", "team", event.target.value)}
                placeholder="The Capy Team (TCT)"
              />
            </label>
            <label className="form-field">
              <span>
                Portfolio URL <small>else uses a link labelled “Portfolio”</small>
              </span>
              <input
                className="input"
                type="url"
                maxLength={500}
                value={about.portfolioUrl || ""}
                onChange={(event) => updateExtras("about", "portfolioUrl", event.target.value)}
                placeholder="https://..."
              />
            </label>
            <label className="form-field two-col-span">
              <span>
                Tagline <small>{(about.tagline || "").length}/160</small>
              </span>
              <input
                className="input"
                maxLength={160}
                value={about.tagline || ""}
                onChange={(event) => updateExtras("about", "tagline", event.target.value)}
                placeholder="coffee in hand, music playing • taking freelance gigs at my own pace"
              />
            </label>
            <label className="form-field">
              <span>
                Time zone <small>for the live local time</small>
              </span>
              <input
                className="input"
                list="time-zone-options"
                maxLength={60}
                value={about.timezone || ""}
                onChange={(event) => updateExtras("about", "timezone", event.target.value)}
                placeholder="Asia/Phnom_Penh"
              />
              <datalist id="time-zone-options">
                {timeZones.map((zone) => (
                  <option key={zone} value={zone} />
                ))}
              </datalist>
            </label>
            <label className="form-field">
              <span>Reply time</span>
              <input
                className="input"
                maxLength={60}
                value={about.replyTime || ""}
                onChange={(event) => updateExtras("about", "replyTime", event.target.value)}
                placeholder="usually replies within a day"
              />
            </label>
          </div>
          <div className="mt-3 p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] space-y-3">
            <SubToggle
              label="Availability badge"
              on={about.availableForWork !== false}
              onText={`Shown as “${AVAILABILITY[availability].label}”`}
              offText="Badge is hidden"
              onChange={(on) => updateExtras("about", "availableForWork", on)}
            />
            {about.availableForWork !== false && (
              <div className="flex flex-wrap items-center gap-2 px-2 pb-1">
                {(
                  [
                    ["open", "🟢 Taking gigs"],
                    ["busy", "🟡 Busy"],
                    ["closed", "🔴 Not available"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateExtras("about", "availability", value)}
                    className={`px-3 py-1.5 rounded text-xs font-mono transition-all border ${availability === value
                      ? "bg-white dark:bg-white/10 text-slate-900 dark:text-white border-[var(--accent)] font-semibold shadow-sm"
                      : "bg-transparent text-slate-600 dark:text-white/50 border-slate-200 dark:border-white/10 hover:text-slate-900 dark:hover:text-white"
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="surface-card editor-section" id="editor-about-page">
          <SectionHeader
            title="About page content"
            detail="Extra content shown only on /about-introduction, so it doesn't repeat your main card."
            action={
              <span className="section-icon">
                <BookOpen size={19} />
              </span>
            }
          />
          {!feature("aboutPage") && (
            <div className="mb-4">
              <HiddenNotice>The About page is switched off in Page features, so none of this is public right now.</HiddenNotice>
            </div>
          )}
          <div className="setting-list mb-4">
            <FeatureToggle
              icon={<BookOpen size={20} strokeWidth={1.8} />}
              title="My story"
              on={details.showStory !== false}
              onText="A longer intro paragraph is shown"
              offText="Story is hidden"
              onChange={(on) => updateExtras("aboutDetails", "showStory", on)}
            />
          </div>
          <label className="form-field mb-6">
            <span>
              Story <small>{(details.story || "").length}/1200</small>
            </span>
            <textarea
              className="input textarea"
              rows={5}
              maxLength={1200}
              value={details.story || ""}
              onChange={(event) => updateExtras("aboutDetails", "story", event.target.value)}
              placeholder="A few sentences about what you do and how you like to work."
            />
          </label>
          <div className="setting-list mb-3">
            <FeatureToggle
              icon={<FolderGit2 size={20} strokeWidth={1.8} />}
              title="Selected projects"
              on={details.showProjects !== false}
              onText="Project cards are shown (a teaser for your portfolio)"
              offText="Projects are hidden"
              onChange={(on) => updateExtras("aboutDetails", "showProjects", on)}
            />
          </div>
          <div className="social-editor-list mb-3">
            {projects.map((project, index) => (
              <div className="social-editor-row" key={project.id}>
                <div className="social-editor-number">{String(index + 1).padStart(2, "0")}</div>
                <div className="field-grid two-col flex-1">
                  <label className="form-field">
                    <span>Title</span>
                    <input
                      className="input"
                      maxLength={60}
                      value={project.title}
                      onChange={(event) => updateProject(index, { title: event.target.value })}
                    />
                  </label>
                  <label className="form-field">
                    <span>
                      Link <small>optional</small>
                    </span>
                    <input
                      className="input"
                      type="url"
                      value={project.url || ""}
                      onChange={(event) => updateProject(index, { url: event.target.value })}
                      placeholder="https://..."
                    />
                  </label>
                  <label className="form-field two-col-span">
                    <span>Description</span>
                    <input
                      className="input"
                      maxLength={200}
                      value={project.description || ""}
                      onChange={(event) => updateProject(index, { description: event.target.value })}
                    />
                  </label>
                  <label className="form-field two-col-span">
                    <span>
                      Tags <small>comma separated, up to 6</small>
                    </span>
                    <input
                      className="input"
                      value={(project.tags ?? []).join(",")}
                      onChange={(event) => updateProject(index, { tags: event.target.value.split(",").slice(0, 6) })}
                      placeholder="Next.js, Networking"
                    />
                  </label>
                </div>
                <button
                  className="icon-button danger"
                  type="button"
                  aria-label={`Remove ${project.title}`}
                  onClick={() => setProjects(projects.filter((_, i) => i !== index))}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          <button
            className="button button-secondary mb-6"
            type="button"
            onClick={addProject}
            disabled={projects.length >= 6}
          >
            <Plus size={16} /> Add project
          </button>
          {(
            [
              ["services", "showServices", "What I do", "e.g. Web development", 8],
              ["stack", "showStack", "Stack & tools", "e.g. Next.js", 20],
              ["currently", "showCurrently", "Right now", "e.g. Learning Rust", 6],
              ["process", "showProcess", "How I work", "e.g. Say hi on Discord with what you need", 6],
            ] as const
          ).map(([key, toggle, title, placeholder, max]) => (
            <div key={key} className="mb-6">
              <div className="setting-list mb-3">
                <FeatureToggle
                  icon={<Sparkles size={20} strokeWidth={1.8} />}
                  title={title}
                  on={details[toggle] !== false}
                  onText={`“${title}” list is shown`}
                  offText={`“${title}” list is hidden`}
                  onChange={(on) => updateExtras("aboutDetails", toggle, on)}
                />
              </div>
              <label className="form-field">
                <span>
                  {title} <small>one per line, up to {max}</small>
                </span>
                <textarea
                  className="input textarea"
                  rows={Math.min(max, 5)}
                  value={(details[key as ListKey] ?? []).join("\n")}
                  onChange={(event) =>
                    updateExtras("aboutDetails", key, event.target.value.split("\n").slice(0, max))
                  }
                  placeholder={placeholder}
                />
              </label>
            </div>
          ))}
          <div className="setting-list mb-3">
            <FeatureToggle
              icon={<CircleHelp size={20} strokeWidth={1.8} />}
              title="FAQ"
              on={details.showFaq !== false}
              onText="Clients can expand quick answers before contacting you"
              offText="FAQ is hidden"
              onChange={(on) => updateExtras("aboutDetails", "showFaq", on)}
            />
          </div>
          <div className="social-editor-list mb-3">
            {faq.map((item, index) => (
              <div className="social-editor-row" key={index}>
                <div className="social-editor-number">{String(index + 1).padStart(2, "0")}</div>
                <div className="field-grid flex-1">
                  <label className="form-field">
                    <span>Question</span>
                    <input
                      className="input"
                      maxLength={120}
                      value={item.question}
                      onChange={(event) =>
                        setFaq(faq.map((f, i) => (i === index ? { ...f, question: event.target.value } : f)))
                      }
                    />
                  </label>
                  <label className="form-field">
                    <span>Answer</span>
                    <textarea
                      className="input textarea"
                      rows={2}
                      maxLength={400}
                      value={item.answer}
                      onChange={(event) =>
                        setFaq(faq.map((f, i) => (i === index ? { ...f, answer: event.target.value } : f)))
                      }
                    />
                  </label>
                </div>
                <button
                  className="icon-button danger"
                  type="button"
                  aria-label={`Remove question ${index + 1}`}
                  onClick={() => setFaq(faq.filter((_, i) => i !== index))}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          <button
            className="button button-secondary mb-6"
            type="button"
            onClick={() => setFaq([...faq, { question: "", answer: "" }])}
            disabled={faq.length >= 8}
          >
            <Plus size={16} /> Add question
          </button>
          <div className="setting-list mb-3">
            <FeatureToggle
              icon={<MessageSquareText size={20} strokeWidth={1.8} />}
              title="Work with me box"
              on={details.showWorkWithMe !== false}
              onText="Portfolio and contact buttons are shown at the bottom"
              offText="The box is hidden"
              onChange={(on) => updateExtras("aboutDetails", "showWorkWithMe", on)}
            />
          </div>
          <label className="form-field">
            <span>
              Contact URL <small>else uses your Discord link</small>
            </span>
            <input
              className="input"
              type="url"
              maxLength={500}
              value={details.contactUrl || ""}
              onChange={(event) => updateExtras("aboutDetails", "contactUrl", event.target.value)}
              placeholder="https://... or mailto:..."
            />
          </label>
          <div className="editor-subheading mt-5">
            <Link2 size={17} />
            <strong>More contact links</strong>
            <span>optional · up to 4 extra buttons</span>
          </div>
          <div className="social-editor-list mb-3">
            {contactLinks.map((link, index) => (
              <div className="social-editor-row" key={index}>
                <div className="social-editor-number">{String(index + 1).padStart(2, "0")}</div>
                <div className="field-grid two-col flex-1">
                  <label className="form-field">
                    <span>Button label</span>
                    <input
                      className="input"
                      maxLength={30}
                      value={link.label}
                      onChange={(event) =>
                        setContactLinks(contactLinks.map((l, i) => (i === index ? { ...l, label: event.target.value } : l)))
                      }
                      placeholder="Telegram"
                    />
                  </label>
                  <label className="form-field">
                    <span>URL</span>
                    <input
                      className="input"
                      maxLength={200}
                      value={link.url}
                      onChange={(event) =>
                        setContactLinks(contactLinks.map((l, i) => (i === index ? { ...l, url: event.target.value } : l)))
                      }
                      placeholder="https://t.me/... or mailto:..."
                    />
                  </label>
                </div>
                <button
                  className="icon-button danger"
                  type="button"
                  aria-label={`Remove ${link.label || "contact link"}`}
                  onClick={() => setContactLinks(contactLinks.filter((_, i) => i !== index))}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => setContactLinks([...contactLinks, { label: "", url: "" }])}
            disabled={contactLinks.length >= 4}
          >
            <Plus size={16} /> Add contact link
          </button>
        </section>

        <section className="surface-card editor-section" id="editor-setup">
          <SectionHeader
            title="Setup specs"
            detail="The hardware you work on — desktop, laptop, or both."
            action={
              <span className="section-icon">
                <Cpu size={19} />
              </span>
            }
          />
          <div className="setting-list mb-4">
            <FeatureToggle
              icon={<Cpu size={20} strokeWidth={1.8} />}
              title="Show setup specs on profile"
              on={setupOn}
              onText="Hardware details are visible to visitors"
              offText="Setup is hidden from the profile and about page"
              onChange={(on) => updateExtras("setup", "enabled", on)}
            />
          </div>
          {setupOn ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
              <SubToggle
                label="Show on Main Page (/)"
                on={setup.showOnMainPage !== false}
                onText="Visible on main page"
                offText="Hidden on main page"
                onChange={(on) => updateExtras("setup", "showOnMainPage", on)}
              />
              <SubToggle
                label="Show on About Page (/about-introduction)"
                on={setup.showOnAboutPage !== false}
                onText="Visible on about page"
                offText="Hidden on about page"
                onChange={(on) => updateExtras("setup", "showOnAboutPage", on)}
              />
            </div>
          ) : (
            <div className="mb-6">
              <HiddenNotice>Setup specs are hidden from visitors. Toggle the switch above to show them.</HiddenNotice>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 mb-6 p-2 rounded-lg bg-slate-100 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5">
            <span className="text-[11px] font-mono uppercase tracking-widest text-slate-500 dark:text-white/40 mr-2">
              Setup type:
            </span>
            {[
              { id: "desktop" as const, label: "Desktop", icon: Cpu },
              { id: "laptop" as const, label: "Laptop", icon: Laptop },
              { id: "both" as const, label: "Both", icon: Zap },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => updateExtras("setup", "setupType", id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition-all border ${setupType === id
                  ? "bg-white dark:bg-white/10 text-slate-900 dark:text-white border-[var(--accent)] font-semibold shadow-sm"
                  : "bg-transparent text-slate-600 dark:text-white/50 border-transparent hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-white/10"
                  }`}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
          {(["desktop", "laptop"] as const)
            .filter((group) => setupType === "both" || setupType === group)
            .map((group) => (
              <div key={group} className="mb-6">
                {setupType === "both" && (
                  <p className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-white/70 border-b border-slate-200 dark:border-white/5 pb-2 mb-4">
                    {group === "desktop" ? <Cpu size={14} /> : <Laptop size={14} />}
                    <strong>{group === "desktop" ? "DESKTOP" : "LAPTOP"}</strong>
                  </p>
                )}
                <div className="field-grid two-col">
                  {SETUP_FIELDS[group].map(([key, label]) => (
                    <label className="form-field" key={key}>
                      <span>{label}</span>
                      <input
                        className="input"
                        maxLength={100}
                        value={(setup[key] as string | null | undefined) || ""}
                        onChange={(event) => updateExtras("setup", key, event.target.value)}
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
        </section>

        <section className="surface-card editor-section">
          <SectionHeader
            title="Search appearance"
            detail="Control how your profile is described in search and previews."
            action={
              <span className="section-icon">
                <Search size={19} />
              </span>
            }
          />
          <div className="field-grid">
            <label className="form-field">
              <span>
                Page title <small>{profile.seoTitle.length}/80</small>
              </span>
              <input
                className="input"
                maxLength={80}
                value={profile.seoTitle}
                onChange={(event) => update("seoTitle", event.target.value)}
              />
            </label>
            <label className="form-field">
              <span>
                Description <small>{profile.seoDescription.length}/160</small>
              </span>
              <textarea
                className="input textarea"
                rows={3}
                maxLength={160}
                value={profile.seoDescription}
                onChange={(event) =>
                  update("seoDescription", event.target.value)
                }
              />
            </label>
            <div className="two-col-span p-4 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Share card (OpenGraph / Twitter)
                  </h4>
                  <p className="text-[11px] font-mono text-slate-600 dark:text-white/50">
                    Auto-generated 1200x630 card with your avatar, bio, role and team when shared on Discord &amp; socials.
                  </p>
                </div>
                <a
                  href="/api/og"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 hover:text-slate-900 dark:text-white/80 dark:hover:text-white text-xs font-mono border border-slate-200 dark:border-white/10 transition-colors flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                >
                  <span>Open full card</span>
                  <ExternalLink size={13} />
                </a>
              </div>
              <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-white/10 aspect-[1200/630] max-w-md bg-slate-100 dark:bg-black/40">
                <img src="/api/og" alt="Share card preview" className="w-full h-full object-cover" />
              </div>
            </div>
          </div>
        </section>

      </div>

      <aside className="editor-aside">
        <div className="preview-heading">
          <span>
            <i /> LIVE PREVIEW
          </span>
          <small>Unsaved changes</small>
        </div>
        <div className="preview-frame">
          <div className="profile-card compact">
            <div className="profile-banner">
              {profile.bannerUrl && <img src={profile.bannerUrl} alt="" />}
            </div>
            <div className="profile-card-body">
              <div className="profile-avatar">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Avatar preview" />
                ) : (
                  profile.displayName.slice(0, 1).toUpperCase()
                )}
              </div>
              <h3>{profile.displayName || "Your name"}</h3>
              <span className="profile-handle">
                @{profile.username || "username"}
              </span>
              <p>{profile.bio || "Your bio will appear here."}</p>
              <div className="preview-link-list">
                {profile.socialLinks.slice(0, 3).map((link, index) => (
                  <div key={index}>
                    <Link2 size={15} />
                    <span>{link.label || "New link"}</span>
                    <ExternalLink size={13} />
                  </div>
                ))}
              </div>
              {(profile.musicUrl || profile.trackTitle) && (
                <div className="preview-soundtrack-badge">
                  <Music2 size={12} />
                  <span className="truncate">
                    {profile.trackTitle || "Profile Soundtrack"}
                    {profile.trackArtist ? ` • ${profile.trackArtist}` : ""}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="preview-tip">
          <CircleHelp size={17} />
          <p>
            Your preview updates as you type. Changes become public once you
            publish.
          </p>
        </div>
      </aside>

      <div className="save-dock">
        <div className="save-status">
          {feedback ? (
            <span
              className={feedback.error ? "error-text" : "success-text"}
              role="status"
            >
              {feedback.error ? <CircleHelp size={16} /> : <Check size={16} />}
              {feedback.text}
            </span>
          ) : (
            <span>Ready to publish your changes</span>
          )}
        </div>
        <div className="save-actions">
          <a
            className="button button-secondary"
            href="/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open profile <ArrowRight size={16} />
          </a>
          <button
            className="button button-primary"
            type="button"
            disabled={saving}
            onClick={save}
          >
            <Save size={16} />
            {saving ? "Publishing..." : "Save & publish"}
          </button>
        </div>
      </div>
    </div>
  );
}