import { describe, expect, it } from "vitest";
import { eventInput, messageInput, profileExtras, profileInput, themeInput } from "../lib/validation";
import { resolveExtras } from "../lib/profile-features";
describe("server validation", () => {
  it("rejects script URLs and malformed social links", () => { const sample = { displayName: "A", username: "alice", bio: "Hi", seoTitle: "A", seoDescription: "A", socialLinks: [{ id: "site", label: "Site", url: "javascript:alert(1)" }] }; expect(profileInput.safeParse(sample).success).toBe(false); });
  it("rejects arbitrary theme CSS and out of range settings", () => { expect(themeInput.safeParse({ name: "x", configuration: { accent: "red", background: "aurora", card: "glass", font: "sans", glow: 101, blur: 0, customCss: "body{}" } }).success).toBe(false); });
  it("requires message length and caps input", () => { expect(messageInput.safeParse({ content: "a" }).success).toBe(false); expect(messageInput.safeParse({ content: "a".repeat(1001) }).success).toBe(false); expect(messageInput.safeParse({ content: "Hello" }).success).toBe(true); });
  it("rejects unsupported event types and external paths", () => { expect(eventInput.safeParse({ eventType: "purchase", pagePath: "/" }).success).toBe(false); expect(eventInput.safeParse({ eventType: "profile_view", pagePath: "/admin" }).success).toBe(false); });
  it("requires unique social link identifiers", () => { expect(profileInput.safeParse({ displayName: "A", username: "alice", bio: "Hi", seoTitle: "A", seoDescription: "A", socialLinks: [{ id: "site", label: "One", url: "https://example.com" }, { id: "site", label: "Two", url: "https://example.org" }] }).success).toBe(false); });
  const base = { displayName: "A", username: "alice", bio: "Hi", seoTitle: "A", seoDescription: "A", socialLinks: [] };

  it("lifts legacy flat rig specs into extras.setup and drops removed modules", () => {
    const parsed = profileExtras.safeParse({
      enabled: false,
      showOnMainPage: false,
      setupType: "laptop",
      laptopModel: "ROG Strix",
      passport: { enabled: true },
      kudos: { gg: 3 },
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data?.setup).toEqual({ enabled: false, showOnMainPage: false, setupType: "laptop", laptopModel: "ROG Strix" });
    expect(parsed.data).not.toHaveProperty("passport");
    expect(parsed.data).not.toHaveProperty("kudos");
  });

  it("validates about info and feature toggles", () => {
    const ok = profileInput.safeParse({
      ...base,
      extras: {
        about: { enabled: true, nickname: "Arzur", team: "The Capy Team (TCT)", portfolioUrl: "https://example.com", availableForWork: true },
        features: { enterScreen: false, viewCounter: true, aboutPage: false },
        setup: { enabled: true, showOnAboutPage: false, cpu: "Ryzen 7" },
      },
    });
    expect(ok.success).toBe(true);
    expect(profileInput.safeParse({ ...base, extras: { about: { portfolioUrl: "javascript:alert(1)" } } }).success).toBe(false);
    expect(profileInput.safeParse({ ...base, extras: { features: { enterScreen: "yes" } } }).success).toBe(false);
  });

  it("accepts partial updates so the settings page cannot reset profile data", () => {
    expect(profileInput.partial().safeParse({ messagesEnabled: false, retentionDays: 30 }).success).toBe(true);
    expect(profileInput.partial().safeParse({ gamingSetup: {} }).success).toBe(false);
  });

  it("validates about-page details and fills defaults", () => {
    expect(profileExtras.safeParse({ aboutDetails: { story: "Hi", services: ["Web"], showStack: false, contactUrl: "https://example.com" } }).success).toBe(true);
    expect(profileExtras.safeParse({ aboutDetails: { services: [""] } }).success).toBe(false);
    expect(profileExtras.safeParse({ aboutDetails: { stack: Array(21).fill("x") } }).success).toBe(false);
    const resolved = resolveExtras({ aboutDetails: { showStack: false } });
    expect(resolved.aboutDetails.showStack).toBe(false);
    expect(resolved.aboutDetails.services?.length).toBeGreaterThan(0);
  });

  it("validates projects, process steps and availability", () => {
    expect(profileExtras.safeParse({
      about: { availability: "busy" },
      aboutDetails: { projects: [{ id: "project-1", title: "Site", tags: ["Next.js"], url: "https://example.com" }], process: ["Say hi"] },
    }).success).toBe(true);
    expect(profileExtras.safeParse({ about: { availability: "maybe" } }).success).toBe(false);
    expect(profileExtras.safeParse({ aboutDetails: { projects: [{ id: "bad id", title: "x" }] } }).success).toBe(false);
    expect(profileExtras.safeParse({ aboutDetails: { projects: [{ id: "p", title: "x", url: "http://insecure.example" }] } }).success).toBe(false);
    expect(resolveExtras({}).about.availability).toBe("open");
  });

  it("accepts https and mailto contact links, rejects others", () => {
    const ok = profileExtras.safeParse({
      aboutDetails: {
        contactUrl: "mailto:me@example.com",
        contactLinks: [
          { label: "Telegram", url: "https://t.me/someone" },
          { label: "Email", url: "mailto:me@example.com" },
        ],
      },
    });
    expect(ok.success).toBe(true);
    expect(profileExtras.safeParse({ aboutDetails: { contactLinks: [{ label: "x", url: "javascript:alert(1)" }] } }).success).toBe(false);
    expect(profileExtras.safeParse({ aboutDetails: { contactLinks: [{ label: "x", url: "mailto:not-an-email" }] } }).success).toBe(false);
    expect(profileExtras.safeParse({ aboutDetails: { contactLinks: Array(5).fill({ label: "x", url: "https://a.com" }) } }).success).toBe(false);
  });

  it("validates time zone and FAQ entries", () => {
    expect(profileExtras.safeParse({ about: { timezone: "Asia/Phnom_Penh", replyTime: "within a day" } }).success).toBe(true);
    expect(profileExtras.safeParse({ about: { timezone: "Mars/Olympus" } }).success).toBe(false);
    expect(profileExtras.safeParse({ aboutDetails: { faq: [{ question: "Small jobs?", answer: "Yes." }] } }).success).toBe(true);
    expect(profileExtras.safeParse({ aboutDetails: { faq: [{ question: "", answer: "x" }] } }).success).toBe(false);
    expect(resolveExtras({}).features.notifyDiscord).toBe(true);
  });

  it("resolves defaults and hides empty or disabled setups", () => {
    const empty = resolveExtras({});
    expect(empty.about.nickname).toBe("Arzur");
    expect(empty.features).toEqual({ enterScreen: true, viewCounter: true, aboutPage: true, localTime: true, notifyDiscord: true });
    expect(empty.showSetupOnMain).toBe(false);

    const filled = resolveExtras({ setup: { cpu: "Ryzen 7", showOnMainPage: false }, features: { viewCounter: false } });
    expect(filled.showSetupOnMain).toBe(false);
    expect(filled.showSetupOnAbout).toBe(true);
    expect(filled.features.viewCounter).toBe(false);
    expect(resolveExtras({ setup: { cpu: "Ryzen 7", enabled: false } }).showSetupOnAbout).toBe(false);
  });
});
