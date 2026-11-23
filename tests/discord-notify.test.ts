import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { isDiscordWebhookConfigured, notifyNewNote } = await import("../lib/discord-notify");

const WEBHOOK = "https://discord.com/api/webhooks/123/abc";

describe("Discord note notifications", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("only accepts real Discord webhook URLs", () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "https://evil.example/api/webhooks/1/x");
    expect(isDiscordWebhookConfigured()).toBe(false);
    vi.stubEnv("DISCORD_WEBHOOK_URL", WEBHOOK);
    expect(isDiscordWebhookConfigured()).toBe(true);
  });

  it("does nothing when not configured", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await notifyNewNote("hello", "https://site/dashboard/messages");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts a truncated preview with mentions disabled", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", WEBHOOK);
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await notifyNewNote(`@everyone ${"x".repeat(400)}`, "https://site/dashboard/messages");
    const [url, init] = fetchMock.mock.calls[0];
    const payload = JSON.parse(init.body);
    expect(url).toBe(WEBHOOK);
    expect(payload.allowed_mentions).toEqual({ parse: [] });
    expect(payload.embeds[0].description.length).toBeLessThanOrEqual(301);
  });

  it("never throws when Discord is down", async () => {
    vi.stubEnv("DISCORD_WEBHOOK_URL", WEBHOOK);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(notifyNewNote("hi", "https://site")).resolves.toBeUndefined();
  });
});
