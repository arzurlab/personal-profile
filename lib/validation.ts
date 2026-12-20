import { z } from "zod";

export const httpsUrl = z.url().max(500).refine(value => {
  try { const url = new URL(value); return url.protocol === "https:" || (process.env.NODE_ENV !== "production" && url.hostname === "localhost" && url.protocol === "http:"); } catch { return false; }
}, "Use a valid HTTPS URL");
const optionalUrl = z.union([httpsUrl, z.literal("")]).transform(v => v || null).nullable().optional();
export const socialLink = z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), label: z.string().trim().min(1).max(40), url: httpsUrl });
// ---------------------------------------------------------------------------
// Profile extras — everything beyond identity, media and links.
// Stored in the `extras` JSON column (DB column name: "gamingSetup").
// ---------------------------------------------------------------------------

const shortText = (max: number) => z.string().trim().max(max).nullable().optional();

/** Hardware setup shown on the profile. */
export const setupSpecs = z.object({
  enabled: z.boolean(),
  showOnMainPage: z.boolean(),
  showOnAboutPage: z.boolean(),
  setupType: z.enum(["desktop", "laptop", "both"]).nullable(),
  cpu: shortText(100),
  gpu: shortText(100),
  ram: shortText(100),
  storage: shortText(100),
  display: shortText(100),
  mouse: shortText(100),
  keyboard: shortText(100),
  headset: shortText(100),
  laptopModel: shortText(100),
  laptopCpu: shortText(100),
  laptopGpu: shortText(100),
  laptopRam: shortText(100),
  laptopStorage: shortText(100),
  laptopDisplay: shortText(100),
}).partial();
export type SetupSpecs = z.infer<typeof setupSpecs>;

function isTimeZone(value: string) {
  if (!value) return true;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const availabilityStatus = z.enum(["open", "busy", "closed"]);
export type AvailabilityStatus = z.infer<typeof availabilityStatus>;

/** The light "who am I" info: nickname, role, team, tagline, portfolio. */
export const aboutInfo = z.object({
  enabled: z.boolean(),
  nickname: shortText(40),
  role: shortText(60),
  team: shortText(80),
  tagline: shortText(160),
  portfolioUrl: optionalUrl,
  /** Whether the availability badge is shown at all. */
  availableForWork: z.boolean(),
  availability: availabilityStatus,
  /** IANA zone, e.g. "Asia/Phnom_Penh" — shown as a live local clock. */
  timezone: z.string().trim().max(60).refine(isTimeZone, "Unknown time zone").nullable().optional(),
  replyTime: shortText(60),
}).partial();
export type AboutInfo = z.infer<typeof aboutInfo>;

/** Page-level switches for the public profile. */
export const featureToggles = z.object({
  enterScreen: z.boolean(),
  viewCounter: z.boolean(),
  aboutPage: z.boolean(),
  localTime: z.boolean(),
  notifyDiscord: z.boolean(),
}).partial();
export type FeatureToggles = z.infer<typeof featureToggles>;

const listOf = (maxItems: number, maxLength: number) =>
  z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);

export const projectItem = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  title: z.string().trim().min(1).max(60),
  description: shortText(200),
  tags: listOf(6, 24).optional(),
  url: optionalUrl,
});
export type ProjectItem = z.infer<typeof projectItem>;

/** A contact link: HTTPS or an email (mailto:) address. */
const mailtoUrl = z.string().trim().max(200).regex(/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/, "Use mailto:name@example.com");
export const contactUrl = z.union([httpsUrl, mailtoUrl]);
const optionalContactUrl = z.union([contactUrl, z.literal("")]).transform(v => v || null).nullable().optional();

export const contactLink = z.object({
  label: z.string().trim().min(1).max(30),
  url: contactUrl,
});
export type ContactLink = z.infer<typeof contactLink>;

export const faqItem = z.object({
  question: z.string().trim().min(1).max(120),
  answer: z.string().trim().min(1).max(400),
});
export type FaqItem = z.infer<typeof faqItem>;

/** Extra content that only appears on the /about-introduction page. */
export const aboutDetails = z.object({
  showStory: z.boolean(),
  story: shortText(1200),
  showServices: z.boolean(),
  services: listOf(8, 80),
  showStack: z.boolean(),
  stack: listOf(20, 30),
  showCurrently: z.boolean(),
  currently: listOf(6, 120),
  showProjects: z.boolean(),
  projects: z.array(projectItem).max(6),
  showProcess: z.boolean(),
  process: listOf(6, 140),
  showFaq: z.boolean(),
  faq: z.array(faqItem).max(8),
  showWorkWithMe: z.boolean(),
  contactUrl: optionalContactUrl,
  /** Extra buttons next to Portfolio / Contact, e.g. Telegram or email. */
  contactLinks: z.array(contactLink).max(4),
}).partial();
export type AboutDetails = z.infer<typeof aboutDetails>;

const SETUP_KEYS = Object.keys(setupSpecs.shape);

/**
 * Older saves kept rig specs flat at the root of the JSON next to ~15 gaming
 * modules. Lift those specs into `setup` so existing data survives; every
 * removed module key is dropped by the object schema below.
 */
function liftLegacySetup(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const record = value as Record<string, unknown>;
  if (record.setup !== undefined) return record;
  const setup: Record<string, unknown> = {};
  for (const key of SETUP_KEYS) if (record[key] !== undefined) setup[key] = record[key];
  return Object.keys(setup).length ? { ...record, setup } : record;
}

export const audioTrack = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  url: httpsUrl,
  title: shortText(80),
  artist: shortText(80),
  coverUrl: optionalUrl,
});
export type AudioTrack = z.infer<typeof audioTrack>;

export const builtInWidgetTypes = [
  "avatar",
  "identity",
  "bio",
  "location",
  "about",
  "discord",
  "steam",
  "socials",
  "music",
  "footer",
  "setup",
  "noteBox",
  "messageWall",
] as const;

export const customWidgetTypes = [
  "custom_card",
  "custom_text",
  "custom_link",
  "custom_badge",
  "custom_divider",
  "custom_image",
  "custom_embed",
  "custom_countdown",
  "custom_copy",
  "custom_spotify",
] as const;

export const widgetType = z.enum([...builtInWidgetTypes, ...customWidgetTypes]);
export type WidgetType = z.infer<typeof widgetType>;

export const widgetStyle = z.object({
  variant: z.enum(["glass", "tinted", "minimal", "solid", "neon", "gradient", "outline", "retro"]).optional(),
  align: z.enum(["left", "center", "right"]).optional(),
  padding: z.enum(["compact", "normal", "spacious"]).optional(),
  rounded: z.enum(["sm", "md", "lg", "full"]).optional(),
}).partial();
export type WidgetStyle = z.infer<typeof widgetStyle>;

export const widgetContentConfig = z.object({
  title: shortText(80),
  body: shortText(600),
  url: optionalUrl,
  imageUrl: optionalUrl,
  buttonLabel: shortText(40),
  badgeText: shortText(40),
  badgeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  dividerLabel: shortText(40),
  height: z.number().int().min(80).max(520).optional(),
  copyValue: shortText(200),
  targetDate: shortText(40),
  numberStyle: z.enum(["cards", "flip", "neon", "minimal", "pill"]).optional(),
}).partial();
export type WidgetContentConfig = z.infer<typeof widgetContentConfig>;

export const layoutWidget = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,50}$/),
  type: widgetType,
  zone: z.enum(["card", "below"]),
  enabled: z.boolean().default(true),
  label: shortText(60),
  style: widgetStyle.optional(),
  config: widgetContentConfig.optional(),
});
export type LayoutWidget = z.infer<typeof layoutWidget>;

export const detailSectionTypes = [
  "hero",
  "story",
  "projects",
  "services",
  "stack",
  "currently",
  "process",
  "setup",
  "faq",
  "workWithMe",
] as const;

export const detailSectionItem = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,50}$/),
  type: z.enum(detailSectionTypes),
  enabled: z.boolean().default(true),
  label: shortText(60),
});
export type DetailSectionItem = z.infer<typeof detailSectionItem>;

export const layoutConfig = z.object({
  widgets: z.array(layoutWidget).max(40).optional(),
  detailSections: z.array(detailSectionItem).max(20).optional(),
  detailWidth: z.number().int().min(420).max(1200).optional(),
  location: shortText(60),
  showVolumeButton: z.boolean().optional(),
  showVinylDisc: z.boolean().optional(),
  cardWidth: z.number().int().min(320).max(1200).optional(),
  cardTint: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  cardOpacity: z.number().int().min(10).max(95).optional(),
  backgroundVideoUrl: optionalUrl,
  particles: z.enum(["none", "stars", "snow", "rain", "dust"]).optional(),
  avatarFrame: z.enum(["none", "glow", "pulse", "rainbow", "neon-ring"]).optional(),
  nameEffect: z.enum(["glow", "shimmer", "rainbow", "typewriter"]).optional(),
  enterText: shortText(40),
}).partial();
export type LayoutConfig = z.infer<typeof layoutConfig>;

export const profileExtras = z.preprocess(
  liftLegacySetup,
  z.object({
    setup: setupSpecs.nullable().optional(),
    about: aboutInfo.nullable().optional(),
    features: featureToggles.nullable().optional(),
    aboutDetails: aboutDetails.nullable().optional(),
    tracks: z.array(audioTrack).max(20).nullable().optional(),
    layout: layoutConfig.nullable().optional(),
  }),
);
export type ProfileExtras = z.infer<typeof profileExtras>;

export const profileInput = z.object({
  displayName: z.string().trim().min(1).max(60), username: z.string().trim().regex(/^[a-zA-Z0-9_.-]{2,30}$/), bio: z.string().trim().max(500),
  status: z.string().trim().max(80).nullable().optional(), avatarUrl: optionalUrl, bannerUrl: optionalUrl, musicUrl: optionalUrl,
  trackTitle: z.string().trim().max(80).nullable().optional(), trackArtist: z.string().trim().max(80).nullable().optional(),
  seoTitle: z.string().trim().min(1).max(80), seoDescription: z.string().trim().max(160), socialLinks: z.array(socialLink).max(12).refine(links => new Set(links.map(link => link.id)).size === links.length, "Link identifiers must be unique"),
  extras: profileExtras.nullable().optional(),
  discordId: z.string().trim().max(40).regex(/^[0-9]*$/).nullable().optional(),
  steamId: z.string().trim().max(120).nullable().optional(),
  publicMessages: z.boolean().optional(), messagesEnabled: z.boolean().optional(), analyticsEnabled: z.boolean().optional(), retentionDays: z.number().int().min(7).max(365).optional(),
}).strict();
export const themeConfig = z.object({ accent: z.string().regex(/^#[0-9a-fA-F]{6}$/), background: z.enum(["aurora", "grid", "plain"]), card: z.enum(["glass", "solid"]), font: z.enum(["sans", "mono"]), glow: z.number().min(0).max(100), blur: z.number().min(0).max(40) }).strict();
export const themeInput = z.object({ name: z.string().trim().min(1).max(40), configuration: themeConfig, isActive: z.boolean().optional() }).strict();
export const defaultTheme = { accent: "#bb9aff", background: "aurora", card: "glass", font: "sans", glow: 60, blur: 18 } as const;
export const messageInput = z.object({ content: z.string().trim().min(2).max(1000), website: z.string().max(100).optional() }).strict();
export const allowedProfilePath = z.enum(["/", "/about-introduction"]);

export const eventInput = z.discriminatedUnion("eventType", [
  z.object({
    eventType: z.literal("profile_view"),
    pagePath: allowedProfilePath.default("/"),
    referrer: z.string().max(500).optional(),
    action: z.string().max(100).optional(),
  }),
  z.object({
    eventType: z.literal("social_link_click"),
    pagePath: allowedProfilePath.default("/"),
    linkId: z.string().regex(/^[a-z0-9-]{1,40}$/),
    referrer: z.string().max(500).optional(),
  }),
]);
