import type {
  AboutDetails,
  AvailabilityStatus,
  AboutInfo,
  FeatureToggles,
  ProfileExtras,
  SetupSpecs,
} from "@/lib/validation";

/** Shown until the "About me" card is edited and saved for the first time. */
export const ABOUT_DEFAULTS: AboutInfo = {
  enabled: true,
  nickname: "Arzur",
  role: "dev / network",
  team: "The Capy Team (TCT)",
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
    "I build things for the web and keep networks running smoothly. These days I freelance with The Capy Team (TCT), picking up gigs at my own pace — usually with a coffee in hand and music playing. My portfolio has the full picture of what I've made.",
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
  };
}

function withoutUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}
