"use client";

import { iconForUrl } from "@/components/link-icons";

type SocialLink = { id: string; label: string; url: string };

export function SocialLinks({
  links,
  pagePath,
  analyticsEnabled,
  variant = "icons",
}: {
  links: SocialLink[];
  pagePath: "/" | "/about-introduction";
  analyticsEnabled: boolean;
  variant?: "icons" | "list";
}) {
  if (!links.length) return null;

  function track(linkId: string) {
    if (!analyticsEnabled) return;
    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "social_link_click", pagePath, linkId }),
      keepalive: true,
    }).catch(() => {});
  }

  return (
    <nav className={`bio-links is-${variant}`} aria-label="Social links">
      {links.map((link) => {
        const Icon = iconForUrl(link.url);
        return (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
            data-label={link.label}
            onClick={() => track(link.id)}
          >
            <Icon size={variant === "icons" ? 20 : 17} />
            {variant === "list" && <span>{link.label}</span>}
          </a>
        );
      })}
    </nav>
  );
}
