"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Sends one privacy-friendly page-view event per page load (if analytics is on). */
export function VisitorTracker({ analyticsEnabled = true }: { analyticsEnabled?: boolean }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!analyticsEnabled) return;
    void fetch("/api/analytics/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "profile_view",
        pagePath: pathname || "/",
        referrer: document.referrer,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname, analyticsEnabled]);

  return null;
}
