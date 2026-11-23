"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";

/** e.g. { time: "20:06", offset: "UTC+7" } for the given IANA zone right now. */
function formatTime(timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZoneName: "shortOffset",
    }).formatToParts(new Date());
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    // "GMT+7" → "UTC+7"; plain "GMT" (offset 0) → "UTC".
    const offset = part("timeZoneName").replace(/^GMT/, "UTC");
    return { time: `${part("hour")}:${part("minute")}`, offset };
  } catch {
    return null;
  }
}

/** "🕐 14:32 local time · usually replies within a day" — updates live. */
export function LocalTime({ timeZone, replyTime }: { timeZone: string; replyTime?: string | null }) {
  // Rendered on the client only, so the server's clock never causes a hydration mismatch.
  const [time, setTime] = useState<ReturnType<typeof formatTime>>(null);

  useEffect(() => {
    const tick = () => setTime(formatTime(timeZone));
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [timeZone]);

  if (!time) return <p className="bio-local-time" aria-hidden="true">&nbsp;</p>;
  return (
    <p className="bio-local-time">
      <Clock3 size={13} />
      <span>
        <strong>{time.time}</strong> <span className="bio-utc">{time.offset}</span> my time
        {replyTime && <> · {replyTime}</>}
      </span>
    </p>
  );
}
