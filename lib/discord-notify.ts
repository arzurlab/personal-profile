import "server-only";

/** The webhook URL is a secret (anyone holding it can post), so it lives in env, not the DB. */
export function isDiscordWebhookConfigured() {
  return /^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\//.test(
    process.env.DISCORD_WEBHOOK_URL ?? "",
  );
}

/**
 * Post a "new note" alert to the owner's Discord channel. Never throws: a
 * Discord outage must not stop a visitor's note from being accepted.
 */
export async function notifyNewNote(content: string, dashboardUrl: string) {
  if (!isDiscordWebhookConfigured()) return;
  const preview = content.length > 300 ? `${content.slice(0, 300)}…` : content;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    await fetch(process.env.DISCORD_WEBHOOK_URL!, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        username: "Profile notes",
        // Visitor text must never ping @everyone, roles or users.
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: "📨 New anonymous note",
            description: preview,
            color: 0xb9a5ff,
            url: dashboardUrl,
            footer: { text: "Pending review · open Dashboard → Messages" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
    clearTimeout(timeout);
  } catch (error) {
    console.error("discord notify", error);
  }
}
