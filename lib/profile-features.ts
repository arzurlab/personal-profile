import type {
  AboutDetails,
  AboutInfo,
  AudioTrack,
  AvailabilityStatus,
  DetailSectionItem,
  FeatureToggles,
  LayoutConfig,
  LayoutWidget,
  ProfileExtras,
  SetupSpecs,
  WidgetType,
} from "@/lib/validation";

/** Shown until the "About me" card is edited and saved for the first time. */
export const ABOUT_DEFAULTS: AboutInfo = {
  enabled: true,
  nickname: "Arzur",
  role: "dev / network",
  team: "Krongdevs",
  tagline: "coffee in hand, music playing • taking freelance gigs at my own pace",
  portfolioUrl: null,
  availableForWork: true,
  availability: "open",
  timezone: "Asia/Phnom_Penh",
  replyTime: "usually replies within a day",
};

export const AVAILABILITY: Record<AvailabilityStatus, { label: string; pitch: string }> = {
  open: {
    label: "Taking freelance gigs",
    pitch: "Open for freelance — small or large, at a pace that keeps quality high.",
  },
  busy: {
    label: "Busy · limited slots",
    pitch: "Pretty booked right now, but small jobs or future dates are welcome — just ask.",
  },
  closed: {
    label: "Not taking work right now",
    pitch: "Not taking new work at the moment, but feel free to say hi or check my portfolio.",
  },
};

/** Starter content for the about page — meant to be rewritten in the editor. */
export const ABOUT_DETAILS_DEFAULTS: AboutDetails = {
  showStory: true,
  story:
    "I build things for the web and keep networks running smoothly. These days I freelance with Krongdevs, picking up gigs at my own pace — usually with a coffee in hand and music playing. My portfolio has the full picture of what I've made.",
  showServices: true,
  services: ["Web development", "Network setup & troubleshooting", "Small freelance projects"],
  showStack: true,
  stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Python", "PostgreSQL", "Prisma", "Azure", "Microsoft 365", "Networking"],
  showCurrently: true,
  currently: ["Building this profile", "Taking freelance gigs"],
  showProjects: true,
  projects: [
    {
      id: "project-1",
      title: "This profile",
      description: "A lean bio page with its own admin dashboard, analytics and anonymous notes.",
      tags: ["Next.js", "Prisma", "PostgreSQL"],
      url: null,
    },
  ],
  showProcess: true,
  process: [
    "Say hi on Discord with what you need",
    "We agree on scope, timeline and price",
    "I build it at a steady pace, with updates along the way",
    "Handover, plus a little support afterwards",
  ],
  showFaq: true,
  faq: [
    {
      question: "Do you take small jobs?",
      answer: "Yes — quick fixes, small sites and one-off network setups are all welcome.",
    },
    {
      question: "How do we get started?",
      answer: "Message me on Discord with what you need and roughly when. I'll reply with questions or a quote.",
    },
    {
      question: "How fast do you work?",
      answer: "At a steady pace that keeps quality high. We agree on a timeline up front, and I post updates along the way.",
    },
  ],
  showWorkWithMe: true,
  contactUrl: null,
};

export const FEATURE_DEFAULTS: Required<FeatureToggles> = {
  enterScreen: true,
  viewCounter: true,
  aboutPage: true,
  localTime: true,
  notifyDiscord: true,
};

export const SETUP_FIELDS = {
  desktop: [
    ["cpu", "CPU"],
    ["gpu", "GPU"],
    ["ram", "RAM"],
    ["storage", "Storage"],
    ["display", "Display"],
    ["keyboard", "Keyboard"],
    ["mouse", "Mouse"],
    ["headset", "Audio"],
  ],
  laptop: [
    ["laptopModel", "Model"],
    ["laptopCpu", "CPU"],
    ["laptopGpu", "GPU"],
    ["laptopRam", "RAM"],
    ["laptopStorage", "Storage"],
    ["laptopDisplay", "Display"],
  ],
} as const satisfies Record<string, readonly (readonly [keyof SetupSpecs, string])[]>;

export type SpecRow = { label: string; value: string };

/** Filled spec rows for the chosen setup type(s), grouped for display. */
export function setupGroups(setup: SetupSpecs | null | undefined) {
  if (!setup) return [];
  const type = setup.setupType || "desktop";
  const pick = (fields: readonly (readonly [keyof SetupSpecs, string])[]) =>
    fields.flatMap(([key, label]) => {
      const value = setup[key];
      return typeof value === "string" && value.trim() ? [{ label, value }] : [];
    });
  const groups: { title: string; rows: SpecRow[] }[] = [];
  if (type !== "laptop") groups.push({ title: "Desktop", rows: pick(SETUP_FIELDS.desktop) });
  if (type !== "desktop") groups.push({ title: "Laptop", rows: pick(SETUP_FIELDS.laptop) });
  return groups.filter((group) => group.rows.length > 0);
}

export const DEFAULT_LAYOUT_WIDGETS: LayoutWidget[] = [
  { id: "avatar", type: "avatar", zone: "card", enabled: true, label: "Avatar" },
  { id: "identity", type: "identity", zone: "card", enabled: true, label: "Name & Handle" },
  { id: "bio", type: "bio", zone: "card", enabled: true, label: "Bio" },
  { id: "location", type: "location", zone: "card", enabled: true, label: "Location Pin" },
  { id: "about", type: "about", zone: "card", enabled: true, label: "About Card" },
  { id: "discord", type: "discord", zone: "card", enabled: true, label: "Discord Presence" },
  { id: "steam", type: "steam", zone: "card", enabled: true, label: "Steam Presence" },
  { id: "socials", type: "socials", zone: "card", enabled: true, label: "Social Links" },
  { id: "footer", type: "footer", zone: "card", enabled: true, label: "Views & About Link" },
  { id: "music", type: "music", zone: "below", enabled: true, label: "Audio Player Bar" },
  { id: "setup", type: "setup", zone: "below", enabled: true, label: "Hardware Setup" },
  { id: "noteBox", type: "noteBox", zone: "below", enabled: true, label: "Leave a Note" },
  { id: "messageWall", type: "messageWall", zone: "below", enabled: true, label: "Visitor Notes Wall" },
];

export const DEFAULT_DETAIL_SECTIONS: DetailSectionItem[] = [
  { id: "hero", type: "hero", enabled: true, label: "Hero Header" },
  { id: "story", type: "story", enabled: true, label: "My Story" },
  { id: "projects", type: "projects", enabled: true, label: "Selected Projects" },
  { id: "services", type: "services", enabled: true, label: "What I Do" },
  { id: "stack", type: "stack", enabled: true, label: "Stack & Tools" },
  { id: "currently", type: "currently", enabled: true, label: "Right Now" },
  { id: "process", type: "process", enabled: true, label: "How I Work" },
  { id: "setup", type: "setup", enabled: true, label: "Hardware Setup" },
  { id: "faq", type: "faq", enabled: true, label: "FAQ" },
  { id: "workWithMe", type: "workWithMe", enabled: true, label: "Work With Me CTA" },
];

export const DETAIL_SECTION_META: Record<
  DetailSectionItem["type"],
  { label: string; description: string }
> = {
  hero: { label: "Hero Header", description: "Avatar, nickname, role & subtitle" },
  story: { label: "My Story", description: "Longer intro paragraph" },
  projects: { label: "Selected Projects", description: "Project cards with tags & links" },
  services: { label: "What I Do", description: "Checklist of services offered" },
  stack: { label: "Stack & Tools", description: "Skill & technology chips" },
  currently: { label: "Right Now", description: "Current focus bullet list" },
  process: { label: "How I Work", description: "Numbered workflow steps" },
  setup: { label: "Hardware Setup", description: "Desktop / laptop specs panel" },
  faq: { label: "FAQ", description: "Expandable question & answer list" },
  workWithMe: { label: "Work With Me CTA", description: "Availability badge, portfolio & contact buttons" },
};

export const DEFAULT_LAYOUT_CONFIG: Required<
  Omit<LayoutConfig, "widgets" | "detailSections" | "location" | "cardTint" | "backgroundVideoUrl" | "enterText">
> & {
  widgets: LayoutWidget[];
  detailSections: DetailSectionItem[];
  detailWidth: number;
  location: string | null;
  cardTint: string | null;
  backgroundVideoUrl: string | null;
  enterText: string;
} = {
  widgets: DEFAULT_LAYOUT_WIDGETS,
  detailSections: DEFAULT_DETAIL_SECTIONS,
  detailWidth: 560,
  location: null,
  showVolumeButton: true,
  showVinylDisc: true,
  cardWidth: 460,
  cardTint: null,
  cardOpacity: 52,
  backgroundVideoUrl: null,
  particles: "none",
  avatarFrame: "glow",
  nameEffect: "glow",
  enterText: "click to enter",
};

export const WIDGET_META: Record<
  WidgetType,
  { label: string; description: string; custom?: boolean; defaultZone: "card" | "below" }
> = {
  avatar: { label: "Avatar", description: "Circular profile picture with glow ring", defaultZone: "card" },
  identity: { label: "Name & Handle", description: "Glowing display name, @handle, status pill", defaultZone: "card" },
  bio: { label: "Bio", description: "Short bio / tagline paragraph", defaultZone: "card" },
  location: { label: "Location Pin", description: "Compact pin + location text (guns.lol style)", defaultZone: "card" },
  about: { label: "About Card", description: "Role, team, local time & availability", defaultZone: "card" },
  discord: { label: "Discord Presence", description: "Live Lanyard status & activity card", defaultZone: "card" },
  steam: { label: "Steam Presence", description: "Live Steam profile & game status", defaultZone: "card" },
  socials: { label: "Social Links", description: "Glowing row of social icon buttons", defaultZone: "card" },
  footer: { label: "Views & About Link", description: "Eye view counter & More about me link", defaultZone: "card" },
  music: { label: "Audio Player Bar", description: "guns.lol vinyl audio bar with playlist", defaultZone: "below" },
  setup: { label: "Hardware Setup", description: "Desktop / laptop spec sheet panel", defaultZone: "below" },
  noteBox: { label: "Leave a Note", description: "Anonymous visitor message box", defaultZone: "below" },
  messageWall: { label: "Visitor Notes Wall", description: "Approved public visitor messages", defaultZone: "below" },
  custom_card: { label: "Custom Card", description: "Glass card with title, body, image & button", custom: true, defaultZone: "below" },
  custom_text: { label: "Text / Quote", description: "Styled heading, quote, or note block", custom: true, defaultZone: "card" },
  custom_link: { label: "Link Button", description: "Prominent clickable CTA pill or card", custom: true, defaultZone: "card" },
  custom_badge: { label: "Status Badge", description: "Glowing badge chip with status dot", custom: true, defaultZone: "card" },
  custom_divider: { label: "Divider", description: "Subtle line divider with optional label", custom: true, defaultZone: "card" },
  custom_image: { label: "Image / GIF", description: "Framed banner, sticker, or GIF panel", custom: true, defaultZone: "below" },
  custom_embed: { label: "Embed", description: "Custom HTTPS iframe widget", custom: true, defaultZone: "below" },
  custom_countdown: { label: "Countdown", description: "Live countdown timer to a date", custom: true, defaultZone: "below" },
  custom_copy: { label: "Copy Button", description: "One-click copy (Discord tag, email, wallet)", custom: true, defaultZone: "card" },
  custom_spotify: { label: "Spotify Embed", description: "Embed a Spotify track, album, or playlist", custom: true, defaultZone: "below" },
};

/** Ensure stored widget lists contain valid IDs and preserve default built-ins if empty. */
export function resolveLayout(layout: LayoutConfig | null | undefined) {
  const storedWidgets = layout?.widgets?.length ? layout.widgets : DEFAULT_LAYOUT_WIDGETS;
  const seen = new Set<string>();
  const widgets = storedWidgets.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  const storedDetail = layout?.detailSections?.length ? layout.detailSections : DEFAULT_DETAIL_SECTIONS;
  const seenDetail = new Set<string>();
  const detailSections = storedDetail.filter((item) => {
    if (seenDetail.has(item.id)) return false;
    seenDetail.add(item.id);
    return true;
  });

  return {
    widgets,
    detailSections,
    detailWidth: layout?.detailWidth ?? DEFAULT_LAYOUT_CONFIG.detailWidth,
    location: layout?.location ?? null,
    showVolumeButton: layout?.showVolumeButton ?? DEFAULT_LAYOUT_CONFIG.showVolumeButton,
    showVinylDisc: layout?.showVinylDisc ?? DEFAULT_LAYOUT_CONFIG.showVinylDisc,
    cardWidth: layout?.cardWidth ?? DEFAULT_LAYOUT_CONFIG.cardWidth,
    cardTint: layout?.cardTint ?? null,
    cardOpacity: layout?.cardOpacity ?? DEFAULT_LAYOUT_CONFIG.cardOpacity,
    backgroundVideoUrl: layout?.backgroundVideoUrl ?? null,
    particles: layout?.particles ?? DEFAULT_LAYOUT_CONFIG.particles,
    avatarFrame: layout?.avatarFrame ?? DEFAULT_LAYOUT_CONFIG.avatarFrame,
    nameEffect: layout?.nameEffect ?? DEFAULT_LAYOUT_CONFIG.nameEffect,
    enterText: layout?.enterText?.trim() || DEFAULT_LAYOUT_CONFIG.enterText,
  };
}

/** Merge playlist tracks with legacy single musicUrl/trackTitle/trackArtist. */
export function resolveTracks(
  primary: {
    musicUrl?: string | null;
    trackTitle?: string | null;
    trackArtist?: string | null;
  },
  extrasTracks: AudioTrack[] | null | undefined,
): AudioTrack[] {
  const list: AudioTrack[] = [];
  if (Array.isArray(extrasTracks)) {
    for (const t of extrasTracks) {
      if (t?.url) list.push(t);
    }
  }
  if (primary.musicUrl && !list.some((t) => t.url === primary.musicUrl)) {
    list.unshift({
      id: "primary-track",
      url: primary.musicUrl,
      title: primary.trackTitle ?? null,
      artist: primary.trackArtist ?? null,
      coverUrl: null,
    });
  }
  return list;
}

/** Resolve stored extras into concrete, default-filled values for rendering. */
export function resolveExtras(extras: ProfileExtras | null | undefined) {
  const setup = extras?.setup ?? {};
  const setupOn = setup.enabled !== false;
  const groups = setupGroups(setup);
  return {
    about: { ...ABOUT_DEFAULTS, ...withoutUndefined(extras?.about ?? {}) },
    features: { ...FEATURE_DEFAULTS, ...withoutUndefined(extras?.features ?? {}) },
    aboutDetails: { ...ABOUT_DETAILS_DEFAULTS, ...withoutUndefined(extras?.aboutDetails ?? {}) },
    setup,
    setupGroups: groups,
    showSetupOnMain: setupOn && setup.showOnMainPage !== false && groups.length > 0,
    showSetupOnAbout: setupOn && setup.showOnAboutPage !== false && groups.length > 0,
    tracks: extras?.tracks ?? [],
    layout: resolveLayout(extras?.layout),
  };
}

function withoutUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}
